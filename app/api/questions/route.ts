// app/api/questions/route.ts
// This API endpoint manages product questions and answers (Q&A) for the store.
// It provides GET to fetch questions for a specific product or all questions (admin only),
// POST to submit questions or answers (with strict admin authorization for official responses),
// PATCH to update content or increment helpful counts, and DELETE to remove records (admin only).
// Fully white-labeled with generic "Atelier Support" branding for universal domain deployment.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendAdminTelegramQuestionAlert } from "@/lib/notifications";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

const QuestionPostSchema = z.object({
  questionId: z.string().min(1).max(80).optional(),
  productId: z.coerce.number().int().positive().optional(),
  author: z.string().max(120).optional(),
  avatar: z.union([z.string().max(600), z.null()]).optional(),
  content: z.string().min(1).max(4000),
  helpfulCount: z.coerce.number().nonnegative().optional(),
});

const QuestionPatchSchema = z
  .object({
    content: z.string().min(1).max(4000).optional(),
    author: z.string().max(120).optional(),
    avatar: z.union([z.string().max(600), z.null()]).optional(),
    role: z.string().max(50).optional(),
  })
  .strip();

// GET handler: retrieves questions for a specific product or all questions across the store.
// The `all=true` parameter is strictly protected and accessible only to administrators.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");
  const all = searchParams.get("all");

  try {
    let questions;
    if (all === "true") {
      const session = await getServerSession(authOptions);
      if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      questions = await prisma.question.findMany({
        include: { answers: { orderBy: { date: "asc" } } },
        orderBy: { date: "desc" },
      });
    } else if (productId) {
      questions = await prisma.question.findMany({
        where: { productId: Number(productId) },
        include: { answers: { orderBy: { date: "asc" } } },
        orderBy: { date: "desc" },
      });
    } else {
      return NextResponse.json({ error: "Product ID or all flag required" }, { status: 400 });
    }

    return NextResponse.json(questions);
  } catch (error) {
    return handleApiError(error, "Fetch Questions");
  }
}

// POST handler: submits a new question or an answer to an existing question.
// Verifies session role to prevent unauthorized users from claiming official "atelier" status.
export async function POST(request: Request) {
  try {
    const body = QuestionPostSchema.parse(await request.json());
    const session = await getServerSession(authOptions);

    // If questionId is provided, we are recording an answer.
    if (body.questionId) {
      // Strictly verify admin session to assign the official atelier response role
      const isAdmin = session?.user?.role === "admin";
      const role = isAdmin ? "atelier" : "community";
      const author = isAdmin ? "Atelier Support" : (body.author || "Community Member");

      const newAnswer = await prisma.answer.create({
        data: {
          questionId: body.questionId,
          author,
          avatar: body.avatar || session?.user?.image || null,
          role,
          content: body.content,
          helpfulCount: 0,
        },
      });
      return NextResponse.json(newAnswer);
    } else {
      // Otherwise, record a new question for the specified product.
      const pId = Number(body.productId);
      if (!pId || !body.content || !body.author) {
        return NextResponse.json(
          { error: "Product ID, author, and question content are required." },
          { status: 400 }
        );
      }

      const newQuestion = await prisma.question.create({
        data: {
          productId: pId,
          author: body.author || "Community Member",
          avatar: body.avatar || session?.user?.image || null,
          content: body.content,
          helpfulCount: Number(body.helpfulCount || 0),
        },
        include: { answers: true },
      });

      // Fetch product title for the admin notification alert.
      const product = await prisma.product.findUnique({
        where: { id: pId },
        select: { title: true },
      });

      // Dispatch real-time Telegram notification to store administrators.
      await sendAdminTelegramQuestionAlert({
        productId: pId,
        productTitle: product?.title,
        author: body.author,
        content: body.content,
      });

      return NextResponse.json(newQuestion);
    }
  } catch (error) {
    return handleApiError(error, "Post Question or Answer");
  }
}

// PATCH handler: updates question/answer content (admin only) or increments helpful vote counters (public).
export async function PATCH(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const questionId = searchParams.get("questionId");
    const answerId = searchParams.get("answerId");
    const body = QuestionPatchSchema.parse(await request.json().catch(() => ({})));

    // Case 1: Updating content body requires administrator authentication
    if (body.content !== undefined) {
      const session = await getServerSession(authOptions);
      if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      if (questionId) {
        const updated = await prisma.question.update({
          where: { id: questionId },
          data: {
            content: body.content,
            ...(body.author && { author: body.author }),
            ...(body.avatar !== undefined && { avatar: body.avatar || null }),
          },
          include: { answers: true },
        });
        return NextResponse.json(updated);
      } else if (answerId) {
        const updated = await prisma.answer.update({
          where: { id: answerId },
          data: {
            content: body.content,
            ...(body.author && { author: body.author }),
            ...(body.role && { role: body.role }),
          },
        });
        return NextResponse.json(updated);
      }
    }

    // Case 2: Increment helpful vote counter
    if (questionId) {
      const updated = await prisma.question.update({
        where: { id: questionId },
        data: { helpfulCount: { increment: 1 } },
        include: { answers: true },
      });
      return NextResponse.json(updated);
    } else if (answerId) {
      const updated = await prisma.answer.update({
        where: { id: answerId },
        data: { helpfulCount: { increment: 1 } },
      });
      return NextResponse.json(updated);
    }

    return NextResponse.json({ error: "ID required" }, { status: 400 });
  } catch (error) {
    return handleApiError(error, "Update Question or Answer");
  }
}

// DELETE handler: permanently removes a question or answer by ID (admin only).
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const questionId = searchParams.get("questionId");
    const answerId = searchParams.get("answerId");

    if (questionId) {
      await prisma.question.delete({ where: { id: questionId } });
      return NextResponse.json({ success: true });
    } else if (answerId) {
      await prisma.answer.delete({ where: { id: answerId } });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "ID required" }, { status: 400 });
  } catch (error) {
    return handleApiError(error, "Delete Question or Answer");
  }
}
