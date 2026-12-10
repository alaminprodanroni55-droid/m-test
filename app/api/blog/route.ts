// app/api/blog/route.ts
// This API endpoint manages blog posts for the Maison Journal. It provides
// CRUD operations (GET, POST, PATCH, DELETE) with proper authentication,
// validation, and instant on-demand cache revalidation across the storefront.

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { revalidatePath, revalidateTag } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BlogPostSchema, BlogPostUpdateSchema } from "@/lib/validations";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

// GET handler: retrieves all blog posts ordered by date descending.
// This endpoint is publicly accessible for the blog page.
export async function GET() {
  try {
    const posts = await prisma.blogPost.findMany({
      orderBy: { date: "desc" },
    });
    return NextResponse.json(posts);
  } catch (error) {
    return handleApiError(error, "Fetch Blog Posts");
  }
}

// POST handler: creates a new blog post. Requires admin authentication.
// Generates an SEO-friendly slug and triggers on-demand cache revalidation.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    // Validate the incoming request payload against the Zod schema.
    const validData = BlogPostSchema.parse(body);

    // Generate a URL-friendly slug from the title, with a fallback identifier.
    const englishSlug = validData.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");

    const generatedId =
      validData.id ||
      (englishSlug && englishSlug.length >= 2
        ? `${englishSlug}-${Math.random().toString(36).substring(2, 6)}`
        : `article-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`);

    // Create the new blog post in the database.
    const newPost = await prisma.blogPost.create({
      data: {
        id: generatedId,
        image: validData.image,
        category: validData.category,
        title: validData.title,
        excerpt: validData.excerpt,
        content: validData.content || null,
      },
    });

    // On-demand cache invalidation যাতে লাইভ সাইটে সাথে সাথে নতুন পোস্ট দেখা যায়
    try {
      revalidatePath("/blog");
      revalidatePath(`/blog/${newPost.id}`);
      revalidatePath("/");
      revalidateTag("blogs");
    } catch (cacheErr) {
      console.warn("[Blog API] Cache revalidation notice on POST:", cacheErr);
    }

    return NextResponse.json(newPost);
  } catch (error) {
    return handleApiError(error, "Create Blog Post");
  }
}

// PATCH handler: updates an existing blog post or creates one if missing.
// Requires admin authentication and purges stale page caches.
export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    // Validate the update payload.
    const validData = BlogPostUpdateSchema.parse(body);
    const { id, ...data } = validData;

    // Upsert the blog post safely.
    const updatedPost = await prisma.blogPost.upsert({
      where: { id },
      update: {
        ...(data.title && { title: data.title }),
        ...(data.category && { category: data.category }),
        ...(data.excerpt && { excerpt: data.excerpt }),
        ...(data.content !== undefined && { content: data.content }),
        ...(data.image && { image: data.image }),
      },
      create: {
        id: id || `article-${Date.now().toString(36)}`,
        title: data.title || "Untitled Article",
        category: data.category || "Editorial",
        excerpt: data.excerpt || "Editorial article summary.",
        content: data.content || null,
        image: data.image || "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=600",
      },
    });

    try {
      revalidatePath("/blog");
      revalidatePath(`/blog/${updatedPost.id}`);
      revalidatePath("/");
      revalidateTag("blogs");
    } catch (cacheErr) {
      console.warn("[Blog API] Cache revalidation notice on PATCH:", cacheErr);
    }

    return NextResponse.json(updatedPost);
  } catch (error) {
    return handleApiError(error, "Update Blog Post");
  }
}

// DELETE handler: permanently removes a blog post by its ID.
// Requires admin authentication and purges paths to remove ghost entries.
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID required" }, { status: 400 });
    }

    await prisma.blogPost.delete({ where: { id } });

    try {
      revalidatePath("/blog");
      revalidatePath(`/blog/${id}`);
      revalidatePath("/");
      revalidateTag("blogs");
    } catch (cacheErr) {
      console.warn("[Blog API] Cache revalidation notice on DELETE:", cacheErr);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Blog Post");
  }
}
