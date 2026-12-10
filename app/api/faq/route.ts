// app/api/faq/route.ts
// This API endpoint manages frequently asked questions (FAQs) displayed on the
// support page. It provides a public GET endpoint to retrieve all FAQs ordered
// by their display order, and admin-protected POST and DELETE endpoints for
// creating and removing FAQ items. Default FAQs are seeded if none exist.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

const FaqSchema = z.object({
  question: z.string().min(1).max(1000),
  answer: z.string().min(1).max(4000),
  order: z.coerce.number().int().nonnegative().default(0),
});

// Default FAQ set used to seed the database when no FAQs are present.
const DEFAULT_FAQS = [
  {
    question: "What are your shipping options and delivery times?",
    answer: "We offer complimentary worldwide insured express shipping on all orders exceeding $150. Standard delivery averages 2-3 business days within the US & Europe.",
    order: 0,
  },
  {
    question: "What is your return and exchange policy?",
    answer: "We offer easy complimentary return collections within 14 days of shipment arrival. Simply navigate to your Account Dashboard under 'Orders'.",
    order: 1,
  },
  {
    question: "How do I find the right size?",
    answer: "We recommend using our interactive 'AI Fit Finder' located on each product page for automated sizing calibration.",
    order: 2,
  },
];

// GET handler: retrieves all FAQs, ordered by the 'order' field ascending.
// If no FAQs exist, seeds the database with default items and returns them.
export async function GET() {
  try {
    let faqs = await prisma.faq.findMany({
      orderBy: { order: "asc" },
    });

    if (faqs.length === 0) {
      await prisma.faq.createMany({ data: DEFAULT_FAQS });
      faqs = await prisma.faq.findMany({ orderBy: { order: "asc" } });
    }

    return NextResponse.json(faqs);
  } catch (error) {
    return handleApiError(error, "Fetch FAQs");
  }
}

// POST handler: creates a new FAQ item. Admin only.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = FaqSchema.parse(await request.json());
    const newFaq = await prisma.faq.create({
      data: body,
    });
    return NextResponse.json(newFaq);
  } catch (error) {
    return handleApiError(error, "Create FAQ");
  }
}

// DELETE handler: permanently removes an FAQ item by ID. Admin only.
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.faq.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete FAQ");
  }
}
