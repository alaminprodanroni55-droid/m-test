// app/api/reviews/route.ts
// This API endpoint manages customer reviews for products.
// It provides GET to fetch approved reviews for a specific product (public,
// paginated) or all reviews (admin only, capped), POST to submit reviews with
// verified patron authorization checks and rate limiting, PATCH to update
// review details (admin) or increment helpful votes (public, rate-limited and
// cookie-deduplicated), and DELETE to remove reviews (admin only).
// Public submissions start in the "Pending" moderation state; only
// "Approved" reviews are served to the storefront and counted in rating
// averages. Product average ratings and reviews count are automatically
// synchronized and Next.js on-demand cache tags are invalidated upon mutation.

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { getServerSession } from "next-auth";
import { revalidateTag } from "next/cache";
import { Prisma } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Moderation lifecycle for reviews. Only "Approved" reviews are public.
const REVIEW_APPROVED = "Approved";
const REVIEW_PENDING = "Pending";
const REVIEW_HIDDEN = "Hidden";

// Review photos/videos are uploaded through /api/upload; the URL arrays are
// capped per review. Votes are deduplicated per browser with an httpOnly
// cookie (server-enforced, unlike a localStorage-only guard).
const VOTE_COOKIE_NAME = "atelier_review_votes";
const VOTE_COOKIE_MAX_ENTRIES = 500;
const VOTE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const ReviewPostSchema = z.object({
  productId: z.coerce.number().int().positive(),
  author: z.string().min(1).max(200),
  avatar: z.union([z.string().max(2000), z.null()]).optional(),
  rating: z.coerce.number().min(1).max(5),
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
    rating: z.coerce.number().min(1).max(5).optional(),
    title: z.string().min(1).max(300).optional(),
    content: z.string().min(1).max(4000).optional(),
    verified: z.boolean().optional(),
    status: z.enum(["Pending", "Approved", "Hidden"]).optional(),
    helpfulCount: z.coerce.number().int().nonnegative().optional(),
    date: z.union([z.string(), z.date()]).optional(),
    response: z.union([z.string().max(6000), z.null()]).optional(),
    images: z.array(z.string().max(2000)).max(10).nullable().optional(),
    videos: z.array(z.string().max(2000)).max(10).nullable().optional(),
  })
  .strip();

// Parses a bounded pagination request: `limit` defaults per caller and is
// hard-capped so an unbounded findMany can never ship the whole table.
function parsePagination(searchParams: URLSearchParams, defaultLimit: number, maxLimit: number) {
  const rawLimit = Number(searchParams.get("limit"));
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), maxLimit) : defaultLimit;
  const rawPage = Number(searchParams.get("page"));
  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
  return { limit, skip: (page - 1) * limit };
}

// Serializes the JSON media fields that may be stored as strings in the DB.
function serializeReview<T extends { images: unknown; videos: unknown }>(review: T) {
  return {
    ...review,
    images: typeof review.images === "string" ? JSON.parse(review.images) : review.images,
    videos: typeof review.videos === "string" ? JSON.parse(review.videos) : review.videos,
  };
}

// Helper function to recalculate and synchronize a product's average rating and
// total review count based on approved reviews only, followed by cache invalidation.
async function syncProductRating(productId: number) {
  try {
    const aggregate = await prisma.review.aggregate({
      where: { productId, status: REVIEW_APPROVED },
      _avg: { rating: true },
      _count: { id: true },
    });

    const totalReviews = aggregate._count.id;
    if (totalReviews === 0) {
      await prisma.product.update({
        where: { id: productId },
        data: { rating: 5.0, reviewsCount: 0 },
      });
    } else {
      const avgRating = Math.round((aggregate._avg.rating ?? 0) * 10) / 10;
      await prisma.product.update({
        where: { id: productId },
        data: { rating: avgRating, reviewsCount: totalReviews },
      });
    }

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

// GET handler: retrieves approved reviews for a product (public, paginated)
// or every review across the store (admin only, capped).
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");
  const all = searchParams.get("all");

  try {
    let reviews;
    let total: number | null = null;

    if (all === "true") {
      const session = await getServerSession(authOptions);
      if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const { limit, skip } = parsePagination(searchParams, 100, 500);
      total = await prisma.review.count();
      reviews = await prisma.review.findMany({
        orderBy: { date: "desc" },
        take: limit,
        skip,
      });
    } else if (productId) {
      const numericProductId = Number(productId);
      if (!Number.isInteger(numericProductId) || numericProductId <= 0) {
        return NextResponse.json({ error: "A valid productId is required" }, { status: 400 });
      }

      const { limit, skip } = parsePagination(searchParams, 50, 100);
      total = await prisma.review.count({
        where: { productId: numericProductId, status: REVIEW_APPROVED },
      });
      reviews = await prisma.review.findMany({
        where: { productId: numericProductId, status: REVIEW_APPROVED },
        orderBy: { date: "desc" },
        take: limit,
        skip,
      });
    } else {
      return NextResponse.json({ error: "Product ID or all flag required" }, { status: 400 });
    }

    const parsedReviews = reviews.map(serializeReview);
    const response = NextResponse.json(parsedReviews);
    if (total !== null) {
      response.headers.set("X-Total-Count", String(total));
    }
    return response;
  } catch (error) {
    return handleApiError(error, "Fetch Reviews");
  }
}

// POST handler: submits a new review with rate limiting and secure
// server-side verified buyer validation. Public submissions enter the
// "Pending" moderation state and client-supplied dates are ignored
// (backdating is an admin capability); admin submissions publish as "Approved".
export async function POST(request: NextRequest) {
  try {
    const limited = rateLimitResponse(await rateLimit(request, "form"));
    if (limited) return limited;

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
        // Exact purchase match through the OrderItem relation — substring
        // matching over the serialized items JSON produced false positives
        // for products whose titles are substrings of other products.
        const purchasedCount = await prisma.orderItem.count({
          where: {
            productId: pId,
            order: {
              email: { equals: userEmail.trim().toLowerCase(), mode: "insensitive" },
              status: { notIn: ["Cancelled", "Refunded"] },
            },
          },
        });

        isVerifiedBuyer = purchasedCount > 0;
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
        status: isAdmin ? REVIEW_APPROVED : REVIEW_PENDING,
        helpfulCount: Number(body.helpfulCount || 0),
        // Backdating is an admin capability; public submissions are dated now.
        date: isAdmin && body.date ? new Date(body.date) : new Date(),
        images: body.images ?? Prisma.JsonNull,
        videos: body.videos ?? Prisma.JsonNull,
        response: null,
      },
    });

    // Recalculate product rating and purge cached views
    await syncProductRating(pId);

    return NextResponse.json(serializeReview(newReview));
  } catch (error) {
    return handleApiError(error, "Submit Review");
  }
}

// PATCH handler: updates review fields (admin only) or increments helpful
// counts (public, rate-limited and cookie-deduplicated).
export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const reviewId = searchParams.get("reviewId");
    if (!reviewId) return NextResponse.json({ error: "Review ID required" }, { status: 400 });

    const body = ReviewPatchSchema.parse(await request.json().catch(() => ({})));

    // If any privileged review field is present, enforce administrator authentication
    if (
      body.response !== undefined ||
      body.status !== undefined ||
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
          ...(body.status !== undefined && { status: body.status }),
          ...(body.helpfulCount !== undefined && { helpfulCount: body.helpfulCount }),
          ...(body.date !== undefined && { date: new Date(body.date) }),
          ...(body.response !== undefined && { response: body.response || null }),
          ...(body.images !== undefined && { images: body.images ?? Prisma.JsonNull }),
          ...(body.videos !== undefined && { videos: body.videos ?? Prisma.JsonNull }),
        },
      });

      // Recalculate rating and refresh cache (approval state changes affect
      // the storefront average and count).
      await syncProductRating(updated.productId);

      return NextResponse.json(serializeReview(updated));
    }

    // Otherwise, increment the helpful vote count (public action). The vote is
    // deduplicated server-side with an httpOnly cookie and rate-limited per
    // IP, so a UI-only localStorage guard can no longer be bypassed freely.
    const limited = rateLimitResponse(await rateLimit(request, "form"));
    if (limited) return limited;

    let votedIds: string[] = [];
    const rawCookie = request.cookies.get(VOTE_COOKIE_NAME)?.value;
    if (rawCookie) {
      try {
        const parsed = JSON.parse(rawCookie);
        if (Array.isArray(parsed)) {
          votedIds = parsed.filter((id): id is string => typeof id === "string");
        }
      } catch {
        votedIds = [];
      }
    }

    if (votedIds.includes(reviewId)) {
      return NextResponse.json({ error: "You have already voted on this review." }, { status: 409 });
    }

    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: { helpfulCount: { increment: 1 } },
    });

    votedIds.push(reviewId);
    if (votedIds.length > VOTE_COOKIE_MAX_ENTRIES) {
      votedIds = votedIds.slice(votedIds.length - VOTE_COOKIE_MAX_ENTRIES);
    }

    const response = NextResponse.json(serializeReview(updated));
    response.cookies.set(VOTE_COOKIE_NAME, JSON.stringify(votedIds), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: VOTE_COOKIE_MAX_AGE,
    });
    return response;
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
