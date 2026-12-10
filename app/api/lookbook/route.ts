// app/api/lookbook/route.ts
//
// CRUD endpoint for lookbook editorials.
// GET is public (used by the storefront); POST/PATCH/DELETE require an
// admin session and revalidate the cached storefront pages after writes.
//
// `productIds` is stored as JSONB but may come back as a stringified array
// from older rows, so every response runs it through the same normaliser.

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
  productIds: z.array(z.coerce.number().int()).max(200).default([]),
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

export async function GET() {
  try {
    let looks = await prisma.lookbook.findMany({
      orderBy: { date: "desc" },
    });

    // First-run bootstrap: seed the curated starter looks so the storefront
    // isn't empty before an admin has added anything.
    if (looks.length === 0) {
      await prisma.lookbook.createMany({
        data: DEFAULT_LOOKS,
      });
      looks = await prisma.lookbook.findMany({
        orderBy: { date: "desc" },
      });
    }

    // Normalise productIds: Prisma may return either a real array or a
    // stringified one depending on how the row was written.
    const parsedLooks = looks.map((l) => ({
      ...l,
      productIds:
        typeof l.productIds === "string"
          ? JSON.parse(l.productIds)
          : (l.productIds as unknown as number[]),
    }));

    return NextResponse.json(parsedLooks);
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
    const newLook = await prisma.lookbook.create({
      data: {
        title: body.title,
        description: body.description,
        image: body.image,
        category: body.category,
        designerNote: body.designerNote || null,
        productIds: body.productIds as unknown as Prisma.InputJsonValue,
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

    return NextResponse.json({
      ...newLook,
      productIds:
        typeof newLook.productIds === "string"
          ? JSON.parse(newLook.productIds)
          : (newLook.productIds as unknown as number[]),
    });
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
          productIds: (data.productIds || []) as unknown as Prisma.InputJsonValue,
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

    return NextResponse.json({
      ...updatedLook,
      productIds:
        typeof updatedLook.productIds === "string"
          ? JSON.parse(updatedLook.productIds)
          : (updatedLook.productIds as unknown as number[]),
    });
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
