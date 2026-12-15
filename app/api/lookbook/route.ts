// app/api/lookbook/route.ts
//
// CRUD endpoint for lookbook editorials.
// GET is public (used by the storefront); POST/PATCH/DELETE require an
// admin session and revalidate the cached storefront pages after writes.
//
// `productIds` is stored as JSONB but may come back as a stringified array
// from older rows, so every response runs it through the same normaliser.
// Tagged product ids must be positive integers that exist in the catalog,
// and the first-run bootstrap seeds behind a transaction-scoped advisory
// lock so two concurrent cold requests can never double-seed the demo
// looks.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { revalidatePath, revalidateTag } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";
import { DEMO_LOOKBOOK } from "@/lib/demoData";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

const LookbookSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(4000),
  image: z.string().min(1).max(2000),
  category: z.string().max(120).default("Editorial"),
  designerNote: z.union([z.string().max(2000), z.null()]).optional(),
  productIds: z.array(z.coerce.number().int().positive()).max(200).default([]),
});

const LookbookPatchSchema = LookbookSchema.partial().and(
  z.object({ id: z.string().min(1).max(80) })
);

// Seed rows used the first time the table is queried on a fresh install
const DEFAULT_LOOKS: Prisma.LookbookCreateManyInput[] = DEMO_LOOKBOOK.map((item) => ({
  title: item.title,
  description: item.description,
  image: item.image,
  category: item.category,
  designerNote: item.designerNote || null,
  productIds: (item.productIds || []) as unknown as Prisma.InputJsonValue,
}));

// Serializes the JSONB productIds field that older rows may have written as
// a raw string.
function normalizeLook<T extends { productIds: unknown }>(look: T) {
  return {
    ...look,
    productIds:
      typeof look.productIds === "string"
        ? JSON.parse(look.productIds)
        : (look.productIds as unknown as number[]),
  };
}

// Verifies every tagged product exists in the catalog. Returns the list of
// missing ids (empty when all are valid); duplicates are ignored.
async function findMissingProductIds(productIds: number[]) {
  const uniqueIds = Array.from(new Set(productIds));
  if (uniqueIds.length === 0) return [];
  const existing = await prisma.product.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true },
  });
  const existingIds = new Set(existing.map((p) => p.id));
  return uniqueIds.filter((id) => !existingIds.has(id));
}

// Seeds the curated starter looks exactly once, even under concurrent cold
// requests: the transaction-scoped advisory lock serializes bootstraps, and
// the emptiness check inside the lock makes the write idempotent.
async function bootstrapDemoLooks() {
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(918273645)`;
    const existing = await tx.lookbook.count();
    if (existing > 0) return;
    await tx.lookbook.createMany({ data: DEFAULT_LOOKS });
  });
}

export async function GET() {
  try {
    let looks = await prisma.lookbook.findMany({
      orderBy: { date: "desc" },
    });

    // First-run bootstrap: seed the curated starter looks so the storefront
    // isn't empty before an admin has added anything.
    if (looks.length === 0) {
      await bootstrapDemoLooks();
      looks = await prisma.lookbook.findMany({
        orderBy: { date: "desc" },
      });
    }

    return NextResponse.json(looks.map(normalizeLook));
  } catch (_error) {
    // Return centralized demo lookbooks if database is unreachable
    return NextResponse.json(DEMO_LOOKBOOK);
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = LookbookSchema.parse(await request.json());

    const missing = await findMissingProductIds(body.productIds);
    if (missing.length > 0) {
      return NextResponse.json(
        { error: `Tagged product(s) not found in the catalog: ${missing.join(", ")}` },
        { status: 400 }
      );
    }

    const newLook = await prisma.lookbook.create({
      data: {
        title: body.title,
        description: body.description,
        image: body.image,
        category: body.category,
        designerNote: body.designerNote || null,
        productIds: Array.from(new Set(body.productIds)) as unknown as Prisma.InputJsonValue,
      },
    });

    // Bust the storefront cache so the new look appears without waiting
    // for the revalidation window.
    try {
      revalidatePath("/");
      revalidatePath("/shop");
      revalidateTag("lookbook");
    } catch (cacheErr) {
      console.warn("[Lookbook API] Cache revalidation notice on POST:", cacheErr);
    }

    return NextResponse.json(normalizeLook(newLook));
  } catch (error) {
    return handleApiError(error, "Create Lookbook");
  }
}

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, ...data } = LookbookPatchSchema.parse(await request.json());

    if (!id) {
      return NextResponse.json({ error: "Lookbook ID is required" }, { status: 400 });
    }

    if (data.productIds !== undefined) {
      const missing = await findMissingProductIds(data.productIds);
      if (missing.length > 0) {
        return NextResponse.json(
          { error: `Tagged product(s) not found in the catalog: ${missing.join(", ")}` },
          { status: 400 }
        );
      }
    }

    // Every field is spread conditionally — omitted keys keep their current
    // value, so this is a partial update rather than a full replace.
    const updatedLook = await prisma.lookbook.update({
      where: { id },
      data: {
        ...(data.title && { title: data.title }),
        ...(data.description && { description: data.description }),
        ...(data.image && { image: data.image }),
        ...(data.category && { category: data.category }),
        ...(data.designerNote !== undefined && { designerNote: data.designerNote }),
        ...(data.productIds !== undefined && {
          productIds: Array.from(new Set(data.productIds || [])) as unknown as Prisma.InputJsonValue,
        }),
      },
    });

    try {
      revalidatePath("/");
      revalidatePath("/shop");
      revalidateTag("lookbook");
    } catch (cacheErr) {
      console.warn("[Lookbook API] Cache revalidation notice on PATCH:", cacheErr);
    }

    return NextResponse.json(normalizeLook(updatedLook));
  } catch (error) {
    return handleApiError(error, "Update Lookbook");
  }
}

export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.lookbook.delete({ where: { id } });

    try {
      revalidatePath("/");
      revalidatePath("/shop");
      revalidateTag("lookbook");
    } catch (cacheErr) {
      console.warn("[Lookbook API] Cache revalidation notice on DELETE:", cacheErr);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Lookbook");
  }
}
