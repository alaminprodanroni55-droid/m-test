// app/api/admin/products/export/route.ts
import { requireAdmin } from "@/lib/api/requireAdmin";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseProductJSON } from "@/lib/productSerializer";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  // Authorize administrator session

  try {
    // 1. Fetch all products from database
    const dbProducts = await prisma.product.findMany({
      orderBy: { id: "asc" },
    });

    // 2. Fetch all reviews and questions concurrently
    const [allReviews, allQuestions] = await Promise.all([
      prisma.review.findMany({
        orderBy: { date: "desc" },
      }),
      prisma.question.findMany({
        include: {
          answers: {
            orderBy: { date: "asc" },
          },
        },
        orderBy: { date: "desc" },
      }),
    ]);

    // 3. Assemble enriched catalog payload with attached reviews and Q&As
    const enrichedCatalog = dbProducts.map((rawProduct) => {
      const parsed = parseProductJSON(rawProduct);
      const productReviews = allReviews.filter((r) => r.productId === rawProduct.id);
      const productQuestions = allQuestions.filter((q) => q.productId === rawProduct.id);

      return {
        ...parsed,
        reviews: productReviews.map((r) => ({
          author: r.author,
          avatar: r.avatar,
          rating: r.rating,
          title: r.title,
          content: r.content,
          verified: r.verified,
          helpfulCount: r.helpfulCount,
          response: r.response,
          images: typeof r.images === "string" ? JSON.parse(r.images) : r.images,
          videos: typeof r.videos === "string" ? JSON.parse(r.videos) : r.videos,
          date: r.date,
        })),
        questions: productQuestions.map((q) => ({
          author: q.author,
          avatar: q.avatar,
          content: q.content,
          helpfulCount: q.helpfulCount,
          date: q.date,
          answers: q.answers.map((ans) => ({
            author: ans.author,
            avatar: ans.avatar,
            role: ans.role,
            content: ans.content,
            helpfulCount: ans.helpfulCount,
            date: ans.date,
          })),
        })),
      };
    });

    return NextResponse.json(enrichedCatalog);
  } catch (error) {
    return handleApiError(error, "Export Products With Reviews and Q&A");
  }
}
