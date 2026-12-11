// app/api/testimonials/route.ts
// This API endpoint manages customer testimonials and success stories displayed
// on the website. It provides a GET endpoint (public) to retrieve all testimonials
// ordered by date (newest first), and POST, PATCH and DELETE endpoints restricted
// to admin users. Testimonials are only ever real admin-configured content.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

const TestimonialSchema = z.object({
  name: z.string().min(1).max(160),
  title: z.string().max(200).default("Verified Patron"),
  avatar: z.union([z.string().max(2000), z.null()]).optional(),
  quote: z.string().min(1).max(2000),
  rating: z.coerce.number().min(0).max(5).default(5),
  image: z.union([z.string().max(2000), z.null()]).optional(),
  video: z.union([z.string().max(2000), z.null()]).optional(),
  verified: z.boolean().optional(),
});

const TestimonialPatchSchema = TestimonialSchema.partial().and(
  z.object({ id: z.string().min(1).max(80) })
);

// GET handler: retrieves all testimonials, newest first. An unconfigured
// collection returns an empty list — demo reviews are never fabricated for
// the public storefront.
export async function GET() {
  try {
    const stories = await prisma.testimonial.findMany({
      orderBy: { date: "desc" },
    });

    return NextResponse.json(stories);
  } catch (_error) {
    // Fail closed: an unreachable database renders no testimonials rather
    // than inventing patron reviews.
    return NextResponse.json([]);
  }
}

// POST handler: creates a new testimonial story. Admin only.
// Accepts name, title, avatar, quote, rating, image, video, and verified flag.
// The verified flag defaults to true if not provided.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = TestimonialSchema.parse(await request.json());
    const newStory = await prisma.testimonial.create({
      data: {
        name: body.name,
        title: body.title || "Verified Patron",
        avatar: body.avatar || null,
        quote: body.quote,
        rating: body.rating,
        image: body.image || null,
        video: body.video || null,
        verified: body.verified !== false,
      },
    });

    return NextResponse.json(newStory);
  } catch (error) {
    return handleApiError(error, "Create Testimonial");
  }
}

// DELETE handler: permanently removes a testimonial by ID. Admin only.
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.testimonial.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Testimonial");
  }
}

// PATCH handler: updates an existing testimonial story by ID. Admin only.
export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const { id, ...data } = TestimonialPatchSchema.parse(await request.json());

    if (!id) {
      return NextResponse.json({ error: "Testimonial ID is required" }, { status: 400 });
    }

    const updated = await prisma.testimonial.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.title !== undefined && { title: data.title || null }),
        ...(data.avatar !== undefined && { avatar: data.avatar || null }),
        ...(data.quote && { quote: data.quote }),
        ...(data.rating !== undefined && { rating: data.rating }),
        ...(data.image !== undefined && { image: data.image || null }),
        ...(data.video !== undefined && { video: data.video || null }),
        ...(data.verified !== undefined && { verified: Boolean(data.verified) }),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error, "Update Testimonial API");
  }
}
