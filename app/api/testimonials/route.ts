// app/api/testimonials/route.ts
// This API endpoint manages customer testimonials and success stories displayed
// on the website. It provides a GET endpoint (public) to retrieve all testimonials
// ordered by date (newest first), and POST and DELETE endpoints restricted to
// admin users for creating and removing testimonials. Default stories are seeded
// automatically when the collection is empty.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEMO_TESTIMONIALS } from "@/lib/demoData";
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

// GET handler: retrieves all testimonials with automated 5-story fallback seeding
export async function GET() {
  try {
    let stories = await prisma.testimonial.findMany({
      orderBy: { date: "desc" },
    });

    // Auto-seed default 5 client stories if database collection is empty
    if (stories.length === 0) {
      await prisma.testimonial.createMany({
        data: DEMO_TESTIMONIALS.map(({ id: _id, ...story }) => story),
      });
      stories = await prisma.testimonial.findMany({
        orderBy: { date: "desc" },
      });
    }

    return NextResponse.json(stories.length > 0 ? stories : DEMO_TESTIMONIALS);
  } catch (_error) {
    // Return centralized demo testimonials if database query fails
    return NextResponse.json(DEMO_TESTIMONIALS);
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
