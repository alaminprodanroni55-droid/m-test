// app/api/reviews/route.ts
// This API endpoint manages customer reviews for products.
// It provides GET to fetch reviews for a specific product or all reviews (admin only),
// POST to submit reviews with verified patron authorization checks,
// PATCH to update review details (admin) or increment helpful votes (public),
// and DELETE to remove reviews (admin only).
// Product average ratings and reviews count are automatically synchronized and
// Next.js on-demand cache tags are invalidated upon mutation.

import { NextResponse } from "next/server";
import { z } from "zod";

import { getServerSession } from "next-auth";
import { revalidateTag } from "next/cache";
import { Prisma } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

const ReviewPostSchema = z.object({
  productId: z.coerce.number().int().positive(),
  author: z.string().min(1).max(200),
  avatar: z.union([z.string().max(2000), z.null()]).optional(),
  rating: z.coerce.number().min(0).max(5),
  title: z.string().min(1).max(300),
  content: z.string().min(1).max(4000),
  email: z.union([z.string().max(200), z.null()]).optional(),
  verified: z.boolean().optional(),
  helpfulCount: z.coerce.number().int().nonnegative().optional(),
  date: z.union([z.string(), z.date()]).optional(),
  images: z.array(z.string().max(2000)).max(10).nullable().optional(),
  videos: z.array(z.string().max(2000)).max(10).nullable().optional(),
});

const ReviewPatchSchema = z
  .object({
    author: z.string().min(1).max(200).optional(),
    avatar: z.union([z.string().max(2000), z.null()]).optional(),
    rating: z.coerce.number().min(0).max(5).optional(),
    title: z.string().min(1).max(300).optional(),
    content: z.string().min(1).max(4000).optional(),
    verified: z.boolean().optional(),
    helpfulCount: z.coerce.number().int().nonnegative().optional(),
    date: z.union([z.string(), z.date()]).optional(),
    response: z.union([z.string().max(6000), z.null()]).optional(),
    images: z.array(z.string().max(2000)).max(10).nullable().optional(),
    videos: z.array(z.string().max(2000)).max(10).nullable().optional(),
  })
  .strip();

// Helper function to recalculate and synchronize a product's average rating and
// total review count based on existing database entries, followed by cache invalidation.
async function syncProductRating(productId: number) {
  try {
    const allReviews = await prisma.review.findMany({
      where: { productId },
      select: { rating: true },
    });

    const totalReviews = allReviews.length;
    if (totalReviews === 0) {
      await prisma.product.update({
        where: { id: productId },
        data: { rating: 5.0, reviewsCount: 0 },
      });

      try {
        revalidateTag("products");
        revalidateTag(`product-${productId}`);
      } catch {}
      return;
    }

    const sumRating = allReviews.reduce((acc, curr) => acc + curr.rating, 0);
    const avgRating = Math.round((sumRating / totalReviews) * 10) / 10;

    await prisma.product.update({
      where: { id: productId },
      data: {
        rating: avgRating,
        reviewsCount: totalReviews,
      },
    });

    // Invalidate product caches so that storefront displays fresh ratings instantly
    try {
      revalidateTag("products");
      revalidateTag(`product-${productId}`);
    } catch (cacheErr) {
      console.warn("Product cache purge warning:", cacheErr);
    }
  } catch (err) {
    console.error("Failed to sync product rating in database:", err);
  }
}

// GET handler: retrieves reviews for a specific product or all reviews across the store.
// The `all=true` parameter is restricted to authenticated administrators.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");
  const all = searchParams.get("all");

  try {
    let reviews;
    if (all === "true") {
      const session = await getServerSession(authOptions);
      if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      reviews = await prisma.review.findMany({
        orderBy: { date: "desc" },
      });
    } else if (productId) {
      reviews = await prisma.review.findMany({
        where: { productId: Number(productId) },
        orderBy: { date: "desc" },
      });
    } else {
      return NextResponse.json({ error: "Product ID or all flag required" }, { status: 400 });
    }

    // Parse JSON fields (images, videos) if stored as strings.
    const parsedReviews = reviews.map((r) => ({
      ...r,
      images: typeof r.images === "string" ? JSON.parse(r.images) : r.images,
      videos: typeof r.videos === "string" ? JSON.parse(r.videos) : r.videos,
    }));

    return NextResponse.json(parsedReviews);
  } catch (error) {
    return handleApiError(error, "Fetch Reviews");
  }
}

// POST handler: submits a new review with secure server-side verified buyer validation.
export async function POST(request: Request) {
  try {
    const body = ReviewPostSchema.parse(await request.json());
    const pId = body.productId;
    const session = await getServerSession(authOptions);

    // Determine verified buyer status securely
    const isAdmin = session?.user?.role === "admin";
    let isVerifiedBuyer = false;

    // Only allow manual verified override if submitted by an authenticated administrator
    if (isAdmin && typeof body.verified === "boolean") {
      isVerifiedBuyer = body.verified;
    } else {
      const userEmail = session?.user?.email || body.email;

      if (userEmail) {
        const targetProduct = await prisma.product.findUnique({
          where: { id: pId },
          select: { title: true },
        });

        if (targetProduct) {
          const userOrders = await prisma.order.findMany({
            where: {
              email: { equals: userEmail.trim().toLowerCase(), mode: "insensitive" },
              status: { notIn: ["Cancelled", "Refunded"] },
            },
          });

          isVerifiedBuyer = userOrders.some((order) =>
            order.items.toLowerCase().includes(targetProduct.title.toLowerCase())
          );
        }
      }
    }

    const newReview = await prisma.review.create({
      data: {
        productId: pId,
        author: body.author,
        avatar: body.avatar || session?.user?.image || null,
        rating: body.rating,
        title: body.title,
        content: body.content,
        verified: isVerifiedBuyer,
        helpfulCount: Number(body.helpfulCount || 0),
        date: body.date ? new Date(body.date) : new Date(),
        images: body.images ?? Prisma.JsonNull,
        videos: body.videos ?? Prisma.JsonNull,
        response: null,
      },
    });

    // Recalculate product rating and purge cached views
    await syncProductRating(pId);

    return NextResponse.json({
      ...newReview,
      images: typeof newReview.images === "string" ? JSON.parse(newReview.images) : newReview.images,
      videos: typeof newReview.videos === "string" ? JSON.parse(newReview.videos) : newReview.videos,
    });
  } catch (error) {
    return handleApiError(error, "Submit Review");
  }
}

// PATCH handler: updates review fields (admin only) or increments helpful counts (public).
export async function PATCH(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const reviewId = searchParams.get("reviewId");
    if (!reviewId) return NextResponse.json({ error: "Review ID required" }, { status: 400 });

    const body = ReviewPatchSchema.parse(await request.json().catch(() => ({})));

    // If any privileged review field is present, enforce administrator authentication
    if (
      body.response !== undefined ||
      body.title !== undefined ||
      body.rating !== undefined ||
      body.author !== undefined ||
      body.avatar !== undefined ||
      body.date !== undefined ||
      body.verified !== undefined
    ) {
      const session = await getServerSession(authOptions);
      if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const updated = await prisma.review.update({
        where: { id: reviewId },
        data: {
          ...(body.author !== undefined && { author: body.author }),
          ...(body.avatar !== undefined && { avatar: body.avatar || null }),
          ...(body.rating !== undefined && { rating: body.rating }),
          ...(body.title !== undefined && { title: body.title }),
          ...(body.content !== undefined && { content: body.content }),
          ...(body.verified !== undefined && { verified: !!body.verified }),
          ...(body.helpfulCount !== undefined && { helpfulCount: body.helpfulCount }),
          ...(body.date !== undefined && { date: new Date(body.date) }),
          ...(body.response !== undefined && { response: body.response || null }),
          ...(body.images !== undefined && { images: body.images ?? Prisma.JsonNull }),
          ...(body.videos !== undefined && { videos: body.videos ?? Prisma.JsonNull }),
        },
      });

      // Recalculate rating and refresh cache
      await syncProductRating(updated.productId);

      return NextResponse.json({
        ...updated,
        images: typeof updated.images === "string" ? JSON.parse(updated.images) : updated.images,
        videos: typeof updated.videos === "string" ? JSON.parse(updated.videos) : updated.videos,
      });
    }

    // Otherwise, increment the helpful vote count (public action)
    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: { helpfulCount: { increment: 1 } },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error, "Update Review");
  }
}

// DELETE handler: permanently removes a review by ID (admin only).
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("reviewId") || searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Review ID required" }, { status: 400 });

    const deleted = await prisma.review.delete({
      where: { id },
    });

    if (deleted) {
      await syncProductRating(deleted.productId);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Review");
  }
}
