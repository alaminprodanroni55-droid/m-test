// app/api/faq/route.ts
// This API endpoint manages frequently asked questions (FAQs) displayed on the
// support page. It provides a public GET endpoint to retrieve all FAQs ordered
// by their display order, and admin-protected POST, PATCH (reorder), and
// DELETE endpoints for managing FAQ items. FAQs are only ever real
// admin-configured content — nothing is ever seeded or fabricated for the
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

// GET handler: retrieves all FAQs, ordered by the 'order' field ascending.
// An unconfigured collection returns an empty list — invented policy claims
// (shipping/return promises) are never fabricated for the public storefront.
export async function GET() {
  try {
    const faqs = await prisma.faq.findMany({
      orderBy: { order: "asc" },
    });

    return NextResponse.json(faqs);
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

// PATCH handler: reorders FAQ items in one atomic transaction. Admin only.
// Accepts the full desired ordering ({ items: [{ id, order }] }) so a drag or
// move always converges on the exact sequence shown in the admin UI.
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

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = FaqReorderSchema.parse(await request.json());
    await prisma.$transaction(
      body.items.map((item) =>
        prisma.faq.update({ where: { id: item.id }, data: { order: item.order } })
      )
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Reorder FAQs");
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
