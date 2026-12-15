// app/api/ugc/route.ts
// This API endpoint manages User-Generated Content (UGC) posts, typically
// sourced from Instagram or other social platforms. It provides a public GET
// endpoint to retrieve UGC posts ordered by date (newest first), and POST,
// PATCH and DELETE endpoints restricted to admin users. Each post includes an
// image, username, likes count, and an optional link to the original Instagram
// post, associated with a product ID for shoppable content.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

// Parses a bounded pagination request: `limit` defaults per caller and is
// hard-capped so an unbounded findMany can never ship the whole table.
function parsePagination(searchParams: URLSearchParams, defaultLimit: number, maxLimit: number) {
  const rawLimit = Number(searchParams.get("limit"));
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), maxLimit) : defaultLimit;
  const rawPage = Number(searchParams.get("page"));
  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
  return { limit, skip: (page - 1) * limit };
}

// Rejects non-http(s) URLs so arbitrary protocols or payloads cannot be
// injected into the storefront gallery or the admin panel.
function isSafeHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

const UgcPostSchema = z.object({
  image: z.string().min(1).max(2000),
  username: z.string().max(120).default("@maison.patron"),
  likes: z.coerce.number().int().nonnegative().default(120),
  productId: z.coerce.number().int().positive(),
  instagramUrl: z.union([z.string().max(600), z.null()]).optional(),
});

// The patch schema is declared field-by-field rather than derived with
// .partial(): UgcPostSchema's field defaults survive .partial() in zod, so an
// omitted username would silently overwrite the stored handle with the
// default instead of keeping its current value.
const UgcPatchSchema = z.object({
  id: z.string().min(1).max(80),
  image: z.string().min(1).max(2000).optional(),
  username: z.string().max(120).optional(),
  likes: z.coerce.number().int().nonnegative().optional(),
  productId: z.coerce.number().int().positive().optional(),
  instagramUrl: z.union([z.string().max(600), z.null()]).optional(),
});

// Verifies a tagged product exists in the catalog so a wrong id surfaces as a
// 400 instead of a raw foreign-key 500.
async function productExists(productId: number) {
  const found = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });
  return found !== null;
}

// GET handler: retrieves UGC posts, newest first, behind a hard pagination
// cap. An unconfigured gallery returns an empty list — demo content is never
// fabricated for the public storefront; the admin UGC tab keeps the starter
// template.
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const { limit, skip } = parsePagination(searchParams, 200, 500);

    const [posts, total] = await Promise.all([
      prisma.ugcPost.findMany({
        orderBy: { date: "desc" },
        take: limit,
        skip,
      }),
      prisma.ugcPost.count(),
    ]);

    return NextResponse.json(posts, {
      headers: { "X-Total-Count": String(total) },
    });
  } catch (_error) {
    // Fail closed: an unreachable database renders no gallery rather than
    // inventing patron posts.
    return NextResponse.json([], { headers: { "X-Total-Count": "0" } });
  }
}

// POST handler: creates a new UGC post. Admin only.
// Expects image URL, username, likes, productId, and optional instagramUrl.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = UgcPostSchema.parse(await request.json());

    if (body.instagramUrl && !isSafeHttpUrl(body.instagramUrl)) {
      return NextResponse.json(
        { error: "Instagram URL must be a valid http(s) URL." },
        { status: 400 }
      );
    }

    if (await productExists(body.productId) === false) {
      return NextResponse.json(
        { error: `Tagged product #${body.productId} not found in the catalog.` },
        { status: 400 }
      );
    }

    const newPost = await prisma.ugcPost.create({
      data: {
        image: body.image,
        username: body.username,
        likes: body.likes,
        productId: body.productId,
        instagramUrl: body.instagramUrl || null,
      },
    });

    return NextResponse.json(newPost);
  } catch (error) {
    return handleApiError(error, "Create UGC Post");
  }
}

// PATCH handler: partially updates an existing UGC post. Admin only. Every
// field is optional — omitted keys keep their current value, so correcting a
// username, likes count, or tagged product never requires delete-and-recreate.
export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, ...data } = UgcPatchSchema.parse(await request.json());

    if (!id) {
      return NextResponse.json({ error: "UGC post ID is required" }, { status: 400 });
    }

    if (data.instagramUrl && !isSafeHttpUrl(data.instagramUrl)) {
      return NextResponse.json(
        { error: "Instagram URL must be a valid http(s) URL." },
        { status: 400 }
      );
    }

    if (data.productId !== undefined && (await productExists(data.productId)) === false) {
      return NextResponse.json(
        { error: `Tagged product #${data.productId} not found in the catalog.` },
        { status: 400 }
      );
    }

    const updatedPost = await prisma.ugcPost.update({
      where: { id },
      data: {
        ...(data.image !== undefined && { image: data.image }),
        ...(data.username !== undefined && { username: data.username }),
        ...(data.likes !== undefined && { likes: data.likes }),
        ...(data.productId !== undefined && { productId: data.productId }),
        ...(data.instagramUrl !== undefined && { instagramUrl: data.instagramUrl || null }),
      },
    });

    return NextResponse.json(updatedPost);
  } catch (error) {
    return handleApiError(error, "Update UGC Post");
  }
}

// DELETE handler: permanently removes a UGC post by its ID. Admin only.
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.ugcPost.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete UGC Post");
  }
}
