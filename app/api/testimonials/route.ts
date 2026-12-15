// app/api/testimonials/route.ts
// This API endpoint manages customer testimonials and success stories displayed
// on the website. It provides a GET endpoint (public) to retrieve testimonials
// ordered by date (newest first), and POST, PATCH and DELETE endpoints restricted
// to admin users. Testimonials are only ever real admin-configured content.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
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

// Rejects non-http(s) media URLs so arbitrary protocols or payloads cannot be
// injected into the storefront or the admin panel.
function isSafeHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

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

// The patch schema is declared field-by-field rather than derived with
// .partial(): TestimonialSchema's title default survives .partial() in zod,
// so an omitted title would silently overwrite the stored value with
// "Verified Patron" instead of keeping its current value.
const TestimonialPatchSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(160).optional(),
  title: z.string().max(200).nullable().optional(),
  avatar: z.union([z.string().max(2000), z.null()]).optional(),
  quote: z.string().min(1).max(2000).optional(),
  rating: z.coerce.number().min(0).max(5).optional(),
  image: z.union([z.string().max(2000), z.null()]).optional(),
  video: z.union([z.string().max(2000), z.null()]).optional(),
  verified: z.boolean().optional(),
});

// Media fields carry admin-supplied URLs; empty strings and null mean "no
// media" and are allowed through.
function hasUnsafeMediaUrl(body: { avatar?: string | null; image?: string | null; video?: string | null }) {
  return (["avatar", "image", "video"] as const).some(
    (field) => body[field] && !isSafeHttpUrl(body[field] as string)
  );
}

// GET handler: retrieves testimonials, newest first, behind a hard pagination
// cap. An unconfigured collection returns an empty list — demo reviews are
// never fabricated for the public storefront.
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const { limit, skip } = parsePagination(searchParams, 200, 500);

    const [stories, total] = await Promise.all([
      prisma.testimonial.findMany({
        orderBy: { date: "desc" },
        take: limit,
        skip,
      }),
      prisma.testimonial.count(),
    ]);

    return NextResponse.json(stories, {
      headers: { "X-Total-Count": String(total) },
    });
  } catch (_error) {
    // Fail closed: an unreachable database renders no testimonials rather
    // than inventing patron reviews.
    return NextResponse.json([], { headers: { "X-Total-Count": "0" } });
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

    if (hasUnsafeMediaUrl(body)) {
      return NextResponse.json(
        { error: "Avatar, image, and video must be valid http(s) URLs." },
        { status: 400 }
      );
    }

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

    if (hasUnsafeMediaUrl(data)) {
      return NextResponse.json(
        { error: "Avatar, image, and video must be valid http(s) URLs." },
        { status: 400 }
      );
    }

    const updated = await prisma.testimonial.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.title !== undefined && { title: data.title || null }),
        ...(data.avatar !== undefined && { avatar: data.avatar || null }),
        ...(data.quote !== undefined && { quote: data.quote }),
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
