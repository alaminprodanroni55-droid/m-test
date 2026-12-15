// app/api/blog/route.ts
// This API endpoint manages blog posts for the Maison Journal. It provides
// GET (public, paginated, optionally filtered to published posts) with admin
// CRUD operations (POST, PATCH, DELETE) behind authentication, Zod
// validation, duplicate-ID retry, and instant on-demand cache revalidation
// across the storefront.

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { revalidatePath, revalidateTag } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BlogPostSchema, BlogPostUpdateSchema } from "@/lib/validations";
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

// Generates a URL-friendly id from the title with a random suffix; the
// fallback covers non-Latin titles that slugify to an empty string.
function generateBlogId(title: string) {
  const englishSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

  return englishSlug && englishSlug.length >= 2
    ? `${englishSlug}-${Math.random().toString(36).substring(2, 8)}`
    : `article-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 8)}`;
}

function purgeBlogCaches(id: string) {
  try {
    revalidatePath("/blog");
    revalidatePath(`/blog/${id}`);
    revalidatePath("/");
    revalidateTag("blogs");
  } catch (cacheErr) {
    console.warn("[Blog API] Cache revalidation notice:", cacheErr);
  }
}

// GET handler: retrieves blog posts ordered by date descending, paginated
// with a hard cap so the whole table can never ship in one response. A
// `status=Published` filter lets public surfaces (homepage journal section)
// exclude drafts; the admin dashboard omits the filter to manage all posts.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  try {
    const { limit, skip } = parsePagination(searchParams, 100, 500);
    const statusFilter = searchParams.get("status");
    const where = statusFilter ? { status: statusFilter } : {};

    const total = await prisma.blogPost.count({ where });
    const posts = await prisma.blogPost.findMany({
      where,
      orderBy: { date: "desc" },
      take: limit,
      skip,
    });

    const response = NextResponse.json(posts);
    response.headers.set("X-Total-Count", String(total));
    return response;
  } catch (error) {
    return handleApiError(error, "Fetch Blog Posts");
  }
}

// POST handler: creates a new blog post. Requires admin authentication.
// Generates a unique SEO-friendly id (with retry on rare collisions) and
// triggers on-demand cache revalidation.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    // Validate the incoming request payload against the Zod schema.
    const validData = BlogPostSchema.parse(body);

    // Retry on the rare duplicate-id collision so the admin sees a created
    // post instead of a raw unique-constraint 500.
    let newPost;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        newPost = await prisma.blogPost.create({
          data: {
            id: validData.id || generateBlogId(validData.title),
            image: validData.image,
            category: validData.category,
            title: validData.title,
            excerpt: validData.excerpt,
            content: validData.content || null,
            status: validData.status || "Published",
          },
        });
        break;
      } catch (err) {
        if ((err as { code?: string })?.code !== "P2002") {
          throw err;
        }
        if (attempt >= 2) {
          break;
        }
      }
    }

    if (!newPost) {
      return NextResponse.json(
        { error: "Could not generate a unique article ID. Please try again." },
        { status: 409 }
      );
    }

    // On-demand cache invalidation so the live site shows the new post instantly
    purgeBlogCaches(newPost.id);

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
        ...(data.status && { status: data.status }),
      },
      create: {
        id: id || `article-${Date.now().toString(36)}`,
        title: data.title || "Untitled Article",
        category: data.category || "Editorial",
        excerpt: data.excerpt || "Editorial article summary.",
        content: data.content || null,
        image: data.image || "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=600",
        status: data.status || "Published",
      },
    });

    purgeBlogCaches(updatedPost.id);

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

    purgeBlogCaches(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Blog Post");
  }
}
