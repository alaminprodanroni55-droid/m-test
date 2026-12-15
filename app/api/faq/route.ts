// app/api/faq/route.ts
// This API endpoint manages frequently asked questions (FAQs) displayed on the
// support page. It provides a public GET endpoint to retrieve FAQs ordered
// by their display order, and admin-protected POST, PATCH (content edits and
// reordering), and DELETE endpoints for managing FAQ items. FAQs are only ever
// real admin-configured content — nothing is ever seeded or fabricated for the
// storefront.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

const FaqSchema = z.object({
  question: z.string().min(1).max(1000),
  answer: z.string().min(1).max(4000),
  order: z.coerce.number().int().nonnegative().default(0),
});

// Parses a bounded pagination request: `limit` defaults per caller and is
// hard-capped so an unbounded findMany can never ship the whole table.
function parsePagination(searchParams: URLSearchParams, defaultLimit: number, maxLimit: number) {
  const rawLimit = Number(searchParams.get("limit"));
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), maxLimit) : defaultLimit;
  const rawPage = Number(searchParams.get("page"));
  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
  return { limit, skip: (page - 1) * limit };
}

// GET handler: retrieves FAQs ordered by the 'order' field ascending, behind a
// hard pagination cap. An unconfigured collection returns an empty list —
// invented policy claims (shipping/return promises) are never fabricated for
// the public storefront.
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const { limit, skip } = parsePagination(searchParams, 200, 500);

    const [faqs, total] = await Promise.all([
      prisma.faq.findMany({
        orderBy: { order: "asc" },
        take: limit,
        skip,
      }),
      prisma.faq.count(),
    ]);

    return NextResponse.json(faqs, {
      headers: { "X-Total-Count": String(total) },
    });
  } catch (error) {
    return handleApiError(error, "Fetch FAQs");
  }
}

// POST handler: creates a new FAQ item. Admin only.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = FaqSchema.parse(await request.json());
    const newFaq = await prisma.faq.create({
      data: body,
    });
    return NextResponse.json(newFaq);
  } catch (error) {
    return handleApiError(error, "Create FAQ");
  }
}

// Reorder payload: the full desired ordering ({ items: [{ id, order }] }) so a
// drag or move always converges on the exact sequence shown in the admin UI.
const FaqReorderSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        order: z.coerce.number().int().nonnegative(),
      })
    )
    .min(1),
});

// Edit payload: corrects an existing item's question, answer, or display
// order without delete-and-recreate (which would lose its translations).
const FaqEditSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1).max(1000).optional(),
  answer: z.string().min(1).max(4000).optional(),
  order: z.coerce.number().int().nonnegative().optional(),
});

// Verifies every referenced FAQ id exists so a stale client surfaces as a
// clean 404 instead of a raw Prisma 500.
async function allFaqIdsExist(ids: string[]) {
  const uniqueIds = Array.from(new Set(ids));
  const existing = await prisma.faq.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true },
  });
  const existingIds = new Set(existing.map((f) => f.id));
  return uniqueIds.filter((id) => !existingIds.has(id));
}

// PATCH handler: admin only. Accepts either a reorder payload ({ items }) or a
// single-item edit payload ({ id, ... }); reorders run in one atomic
// transaction.
export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await request.json();

    if (Array.isArray(raw?.items)) {
      const body = FaqReorderSchema.parse(raw);
      const missing = await allFaqIdsExist(body.items.map((item) => item.id));
      if (missing.length > 0) {
        return NextResponse.json(
          { error: `FAQ item(s) not found: ${missing.join(", ")}` },
          { status: 404 }
        );
      }
      await prisma.$transaction(
        body.items.map((item) =>
          prisma.faq.update({ where: { id: item.id }, data: { order: item.order } })
        )
      );
      return NextResponse.json({ success: true });
    }

    const { id, ...data } = FaqEditSchema.parse(raw);

    if (!id) {
      return NextResponse.json({ error: "FAQ ID is required" }, { status: 400 });
    }

    const missing = await allFaqIdsExist([id]);
    if (missing.length > 0) {
      return NextResponse.json({ error: "FAQ item not found." }, { status: 404 });
    }

    const updated = await prisma.faq.update({
      where: { id },
      data: {
        ...(data.question !== undefined && { question: data.question }),
        ...(data.answer !== undefined && { answer: data.answer }),
        ...(data.order !== undefined && { order: data.order }),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error, "Update FAQs");
  }
}

// DELETE handler: permanently removes an FAQ item by ID. Admin only.
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.faq.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete FAQ");
  }
}
