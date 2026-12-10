// app/api/ugc/route.ts
// This API endpoint manages User-Generated Content (UGC) posts, typically
// sourced from Instagram or other social platforms. It provides a public GET
// endpoint to retrieve all UGC posts ordered by date (newest first), and POST
// and DELETE endpoints restricted to admin users for adding and removing posts.
// Each post includes an image, username, likes count, and an optional link to
// the original Instagram post, associated with a product ID for shoppable content.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEMO_UGC_POSTS } from "@/lib/demoData";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

const UgcPostSchema = z.object({
  image: z.string().min(1).max(2000),
  username: z.string().max(120).default("@maison.patron"),
  likes: z.coerce.number().int().nonnegative().default(120),
  productId: z.coerce.number().int().positive(),
  instagramUrl: z.union([z.string().max(600), z.null()]).optional(),
});

// GET handler: retrieves all UGC posts with automated fallback seeding
export async function GET() {
  try {
    let posts = await prisma.ugcPost.findMany({
      orderBy: { date: "desc" },
    });

    // Auto-seed default UGC posts if database collection is empty
    if (posts.length === 0) {
      await prisma.ugcPost.createMany({
        data: DEMO_UGC_POSTS.map(({ id: _id, ...item }) => item),
      });
      posts = await prisma.ugcPost.findMany({
        orderBy: { date: "desc" },
      });
    }

    return NextResponse.json(posts.length > 0 ? posts : DEMO_UGC_POSTS);
  } catch (_error) {
    // Return centralized demo UGC posts if database query fails
    return NextResponse.json(DEMO_UGC_POSTS);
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
