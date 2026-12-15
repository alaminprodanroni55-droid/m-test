// app/api/questions/route.ts
// This API endpoint manages product questions and answers (Q&A) for the store.
// It provides GET to fetch approved questions for a specific product (public,
// paginated) or all questions (admin only, capped), POST to submit questions
// or answers (with strict admin authorization for official responses, rate
// limited), PATCH to update content or moderation status (admin only) or
// increment helpful counts (public, rate-limited and cookie-deduplicated),
// and DELETE to remove records (admin only).
// Public submissions start in the "Pending" moderation state; only
// "Approved" questions and answers are served to the storefront.
// Fully white-labeled with generic "Atelier Support" branding for universal
// domain deployment.

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendAdminTelegramQuestionAlert } from "@/lib/notifications";
import { handleApiError } from "@/lib/error-handler";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Moderation lifecycle for Q&A. Only "Approved" questions and answers are
// public; public submissions start as "Pending" and administrators approve,
// hide, or edit them from the admin Q&A directory.
const QA_APPROVED = "Approved";
const QA_PENDING = "Pending";

// Helpful votes are deduplicated per browser with an httpOnly cookie
// (server-enforced, unlike a localStorage-only guard).
const VOTE_COOKIE_NAME = "atelier_qa_votes";
const VOTE_COOKIE_MAX_ENTRIES = 500;
const VOTE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

// "Atelier Support" is the reserved official responder identity; only an
// admin session may post under it.
const RESERVED_ATIELER_AUTHOR = "atelier support";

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
    status: z.enum(["Pending", "Approved", "Hidden"]).optional(),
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

// Rejects non-http(s) avatar URLs so arbitrary protocols or payloads cannot be
// injected into the storefront or the admin panel.
function isSafeHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

// "Atelier Support" is the official responder identity; a public submission
// may not claim it.
function isReservedAtelierAuthor(author: string) {
  return author.trim().toLowerCase() === RESERVED_ATIELER_AUTHOR;
}

// GET handler: retrieves approved questions for a specific product (public,
// paginated) or every question across the store (admin only, capped).
// The `all=true` parameter is strictly protected and accessible only to
// administrators.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");
  const all = searchParams.get("all");

  try {
    let questions;
    let total: number | null = null;

    if (all === "true") {
      const session = await getServerSession(authOptions);
      if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const { limit, skip } = parsePagination(searchParams, 100, 500);
      total = await prisma.question.count();
      questions = await prisma.question.findMany({
        include: { answers: { orderBy: { date: "asc" } } },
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
      total = await prisma.question.count({
        where: { productId: numericProductId, status: QA_APPROVED },
      });
      questions = await prisma.question.findMany({
        where: { productId: numericProductId, status: QA_APPROVED },
        include: { answers: { where: { status: QA_APPROVED }, orderBy: { date: "asc" } } },
        orderBy: { date: "desc" },
        take: limit,
        skip,
      });
    } else {
      return NextResponse.json({ error: "Product ID or all flag required" }, { status: 400 });
    }

    const response = NextResponse.json(questions);
    if (total !== null) {
      response.headers.set("X-Total-Count", String(total));
    }
    return response;
  } catch (error) {
    return handleApiError(error, "Fetch Questions");
  }
}

// POST handler: submits a new question or an answer to an existing question.
// Verifies session role to prevent unauthorized users from claiming official
// "atelier" status. Public submissions are rate limited and start as
// "Pending" until an administrator approves them.
export async function POST(request: NextRequest) {
  try {
    const limited = rateLimitResponse(await rateLimit(request, "form"));
    if (limited) return limited;

    const body = QuestionPostSchema.parse(await request.json());
    const session = await getServerSession(authOptions);
    const isAdmin = session?.user?.role === "admin";

    // If questionId is provided, we are recording an answer.
    if (body.questionId) {
      // Strictly verify admin session to assign the official atelier response role
      const role = isAdmin ? "atelier" : "community";
      const author = isAdmin ? "Atelier Support" : (body.author || "Community Member");

      if (!isAdmin && isReservedAtelierAuthor(author)) {
        return NextResponse.json(
          { error: "This author name is reserved for official responses." },
          { status: 403 }
        );
      }

      if (body.avatar && !isSafeHttpUrl(body.avatar)) {
        return NextResponse.json(
          { error: "Avatar must be a valid http(s) URL." },
          { status: 400 }
        );
      }

      const newAnswer = await prisma.answer.create({
        data: {
          questionId: body.questionId,
          author,
          avatar: body.avatar || session?.user?.image || null,
          role,
          content: body.content,
          helpfulCount: 0,
          status: isAdmin ? QA_APPROVED : QA_PENDING,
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

      if (!isAdmin && isReservedAtelierAuthor(body.author)) {
        return NextResponse.json(
          { error: "This author name is reserved for official responses." },
          { status: 403 }
        );
      }

      if (body.avatar && !isSafeHttpUrl(body.avatar)) {
        return NextResponse.json(
          { error: "Avatar must be a valid http(s) URL." },
          { status: 400 }
        );
      }

      // Verify the product exists so an invalid reference fails with a clear
      // 404 instead of a generic database error.
      const product = await prisma.product.findUnique({
        where: { id: pId },
        select: { title: true },
      });
      if (!product) {
        return NextResponse.json({ error: "Product not found." }, { status: 404 });
      }

      const newQuestion = await prisma.question.create({
        data: {
          productId: pId,
          author: body.author || "Community Member",
          avatar: body.avatar || session?.user?.image || null,
          content: body.content,
          helpfulCount: Number(body.helpfulCount || 0),
          status: isAdmin ? QA_APPROVED : QA_PENDING,
        },
        include: { answers: true },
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

// PATCH handler: updates question/answer content or moderation status (admin
// only) or increments helpful vote counters (public, rate-limited and
// cookie-deduplicated).
export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const questionId = searchParams.get("questionId");
    const answerId = searchParams.get("answerId");
    const body = QuestionPatchSchema.parse(await request.json().catch(() => ({})));

    // Case 1: Updating content or moderation state requires administrator
    // authentication.
    if (
      body.content !== undefined ||
      body.status !== undefined ||
      body.author !== undefined ||
      body.avatar !== undefined ||
      body.role !== undefined
    ) {
      const session = await getServerSession(authOptions);
      if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      if (questionId) {
        const updated = await prisma.question.update({
          where: { id: questionId },
          data: {
            ...(body.content !== undefined && { content: body.content }),
            ...(body.author !== undefined && { author: body.author }),
            ...(body.avatar !== undefined && { avatar: body.avatar || null }),
            ...(body.status !== undefined && { status: body.status }),
          },
          include: { answers: true },
        });
        return NextResponse.json(updated);
      } else if (answerId) {
        const updated = await prisma.answer.update({
          where: { id: answerId },
          data: {
            ...(body.content !== undefined && { content: body.content }),
            ...(body.author !== undefined && { author: body.author }),
            ...(body.role !== undefined && { role: body.role }),
            ...(body.status !== undefined && { status: body.status }),
          },
        });
        return NextResponse.json(updated);
      }

      return NextResponse.json({ error: "ID required" }, { status: 400 });
    }

    // Case 2: Increment helpful vote counter (public action). The vote is
    // deduplicated server-side with an httpOnly cookie and rate-limited per
    // IP, so a UI-only localStorage guard can no longer be bypassed freely.
    const limited = rateLimitResponse(await rateLimit(request, "form"));
    if (limited) return limited;

    if (!questionId && !answerId) {
      return NextResponse.json({ error: "ID required" }, { status: 400 });
    }

    const voteKey = questionId || answerId || "";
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

    if (votedIds.includes(voteKey)) {
      return NextResponse.json({ error: "You have already voted on this item." }, { status: 409 });
    }

    let updated;
    if (questionId) {
      updated = await prisma.question.update({
        where: { id: questionId },
        data: { helpfulCount: { increment: 1 } },
        include: { answers: true },
      });
    } else {
      updated = await prisma.answer.update({
        where: { id: answerId! },
        data: { helpfulCount: { increment: 1 } },
      });
    }

    votedIds.push(voteKey);
    if (votedIds.length > VOTE_COOKIE_MAX_ENTRIES) {
      votedIds = votedIds.slice(votedIds.length - VOTE_COOKIE_MAX_ENTRIES);
    }

    const response = NextResponse.json(updated);
    response.cookies.set(VOTE_COOKIE_NAME, JSON.stringify(votedIds), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: VOTE_COOKIE_MAX_AGE,
    });
    return response;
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
