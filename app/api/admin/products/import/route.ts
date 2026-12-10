// app/api/admin/products/import/route.ts
import { requireAdmin } from "@/lib/api/requireAdmin";

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { stringifyProductJSON } from "@/lib/productSerializer";
import { revalidateTag, revalidatePath } from "next/cache";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

// Envelope for the bulk-import payload. Reserved relation keys are typed so
// the restore loop stays type-safe; every other product field is forwarded
// verbatim to the serializer, which guards unknown shapes.
const ImportReviewSchema = z.object({
  author: z.string().max(200).optional(),
  avatar: z.string().max(2000).nullable().optional(),
  rating: z.coerce.number().min(0).max(5).optional(),
  title: z.string().max(300).optional(),
  content: z.string().max(8000).optional(),
  verified: z.boolean().optional(),
  helpfulCount: z.coerce.number().int().nonnegative().optional(),
  date: z.union([z.string(), z.date()]).optional(),
  images: z.array(z.string().max(2000)).nullable().optional(),
  videos: z.array(z.string().max(2000)).nullable().optional(),
  response: z.string().max(6000).nullable().optional(),
});

const ImportAnswerSchema = z.object({
  author: z.string().max(200).optional(),
  avatar: z.string().max(2000).nullable().optional(),
  role: z.string().max(50).optional(),
  content: z.string().max(8000).optional(),
  helpfulCount: z.coerce.number().int().nonnegative().optional(),
  date: z.union([z.string(), z.date()]).optional(),
});

const ImportQuestionSchema = z.object({
  author: z.string().max(200).optional(),
  avatar: z.string().max(2000).nullable().optional(),
  content: z.string().max(8000).optional(),
  helpfulCount: z.coerce.number().int().nonnegative().optional(),
  date: z.union([z.string(), z.date()]).optional(),
  answers: z.array(ImportAnswerSchema).optional(),
});

const ImportPayloadSchema = z
  .array(
    z
      .object({
        rating: z.coerce.number().min(0).max(5).optional(),
        reviewsCount: z.coerce.number().int().nonnegative().optional(),
        reviews: z.array(ImportReviewSchema).optional(),
        questions: z.array(ImportQuestionSchema).optional(),
      })
      .catchall(z.unknown())
  )
  .min(1)
  .max(3000);

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  // 1. Authorize administrator session

  try {
    const productsData = ImportPayloadSchema.parse(await request.json());

    let importedCount = 0;

    // 2. Iterate and persist products with attached reviews and Q&A
    for (const item of productsData) {
      const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, reviews, questions, ...productPayload } = item;
      const dbPayload = stringifyProductJSON(productPayload as Record<string, unknown>);

      const createdProduct = await prisma.product.create({
        data: {
          ...dbPayload,
          rating: item.rating ?? 5.0,
          reviewsCount: item.reviewsCount ?? 0,
        },
      });

      // Restore reviews if present in exported payload
      if (Array.isArray(reviews) && reviews.length > 0) {
        for (const rev of reviews) {
          await prisma.review.create({
            data: {
              productId: createdProduct.id,
              author: rev.author || "Patron",
              avatar: rev.avatar || null,
              rating: Number(rev.rating) || 5,
              title: rev.title || "Feedback",
              content: rev.content || "",
              verified: Boolean(rev.verified),
              helpfulCount: Number(rev.helpfulCount) || 0,
              date: rev.date ? new Date(rev.date) : new Date(),
              images: rev.images ? rev.images : Prisma.JsonNull,
              videos: rev.videos ? rev.videos : Prisma.JsonNull,
              response: rev.response || null,
            },
          });
        }
      }

      // Restore questions and answers if present in exported payload
      if (Array.isArray(questions) && questions.length > 0) {
        for (const q of questions) {
          const createdQuestion = await prisma.question.create({
            data: {
              productId: createdProduct.id,
              author: q.author || "Guest",
              avatar: q.avatar || null,
              content: q.content || "",
              helpfulCount: Number(q.helpfulCount) || 0,
              date: q.date ? new Date(q.date) : new Date(),
            },
          });

          if (Array.isArray(q.answers) && q.answers.length > 0) {
            for (const ans of q.answers) {
              await prisma.answer.create({
                data: {
                  questionId: createdQuestion.id,
                  author: ans.author || "Atelier Support",
                  avatar: ans.avatar || null,
                  role: ans.role || "community",
                  content: ans.content || "",
                  helpfulCount: Number(ans.helpfulCount) || 0,
                  date: ans.date ? new Date(ans.date) : new Date(),
                },
              });
            }
          }
        }
      }

      importedCount++;
    }

    // 3. Synchronize PostgreSQL auto-increment sequence to prevent P2002 duplicate key errors
    try {
      await prisma.$executeRawUnsafe(
        `SELECT setval(pg_get_serial_sequence('"Product"', 'id'), coalesce(max(id)+1, 1), false) FROM "Product";`
      );
    } catch (seqError) {
      console.warn("[Import API] Sequence synchronization notice:", seqError);
    }

    // 4. Invalidate cache tags so the imported catalog updates instantly
    try {
      revalidateTag("products");
      revalidatePath("/shop");
      revalidatePath("/");
    } catch (cacheErr) {
      console.warn("[Import API] Cache revalidation notice:", cacheErr);
    }

    return NextResponse.json({
      success: true,
      message: `Successfully imported ${importedCount} products into the catalog.`,
      count: importedCount,
    });
  } catch (error) {
    return handleApiError(error, "Import Products API");
  }
}
