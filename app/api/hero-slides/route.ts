// app/api/hero-slides/route.ts
// This API endpoint manages the hero slides (banners) displayed on the homepage.
// It provides GET (public) to retrieve all slides ordered by display order,
// and POST and DELETE handlers restricted to admin users for content management.
// Default slides are automatically seeded when no slides exist in the database.
// If the database is unreachable or unconfigured, GET falls back to the
// built-in default slides instead of returning an error response.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEMO_HERO_SLIDES } from "@/lib/demoData";
import { handleApiError } from "@/lib/error-handler";
import {
  MAX_HERO_SLIDES,
  isValidHeroCtaHref,
  isValidHeroMediaUrl,
  heroCtaLinkOrNull,
  heroCtaTextOrDefault,
  heroSubtitleOrEmpty,
  heroTitleOrEmpty,
  normalizeHeroSlideType,
} from "@/lib/hero-slides";

export const dynamic = "force-dynamic";

const HeroSlideSchema = z.object({
  type: z.string().max(40).default("image"),
  mediaUrl: z.string().min(1).max(2000),
  subtitle: z.string().max(300).default(""),
  title: z.string().min(1).max(300),
  ctaText: z.string().max(80).default("Explore Collection"),
  ctaLink: z.string().max(300).default("/shop"),
  order: z.coerce.number().int().nonnegative().default(0),
});

const HeroSlidePatchSchema = HeroSlideSchema.partial()
  .extend({
    type: z.string().max(40).optional(),
    mediaUrl: z.string().min(1).max(2000).optional(),
    subtitle: z.string().min(1).max(300).optional(),
    title: z.string().min(1).max(300).optional(),
  })
  .and(z.object({ id: z.string().min(1).max(80) }));

// GET handler: retrieves all hero slides from the database, ordered by their
// display position (order field ascending). If no slides exist, seeds the
// default slides and returns them. If the database is unreachable or
// unconfigured, serves the default slides directly without touching the
// database, so the storefront never renders a broken hero section.
export async function GET() {
  try {
    let slides = await prisma.heroSlide.findMany({
      orderBy: { order: "asc" },
    });

    // Seed default slides if the collection is empty.
    if (slides.length === 0) {
      await prisma.heroSlide.createMany({
        data: DEMO_HERO_SLIDES.map(({ id: _id, ...slide }) => slide),
      });
      slides = await prisma.heroSlide.findMany({
        orderBy: { order: "asc" },
      });
    }

    return NextResponse.json(slides);
  } catch (_error) {
    // Return centralized demo fallback slides when database is unreachable
    return NextResponse.json(DEMO_HERO_SLIDES);
  }
}

// POST handler: creates a new hero slide. Admin only.
// Accepts all slide fields with sensible defaults for optional fields.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = HeroSlideSchema.parse(await request.json());

    if (!isValidHeroMediaUrl(body.mediaUrl)) {
      return NextResponse.json(
        { error: "Media URL must be a full http(s):// link." },
        { status: 400 }
      );
    }
    if (!isValidHeroCtaHref(body.ctaLink)) {
      return NextResponse.json(
        { error: "Button link must be a relative route (/shop) or a full http(s):// URL." },
        { status: 400 }
      );
    }

    const existingCount = await prisma.heroSlide.count();
    if (existingCount >= MAX_HERO_SLIDES) {
      return NextResponse.json(
        { error: `Hero banner limit reached (${MAX_HERO_SLIDES}). Delete a banner first.` },
        { status: 400 }
      );
    }

    const newSlide = await prisma.heroSlide.create({
      data: {
        type: normalizeHeroSlideType(body.type),
        mediaUrl: body.mediaUrl.trim(),
        subtitle: heroSubtitleOrEmpty(body.subtitle),
        title: heroTitleOrEmpty(body.title),
        ctaText: heroCtaTextOrDefault(body.ctaText),
        ctaLink: heroCtaLinkOrNull(body.ctaLink) || "/shop",
        order: body.order,
      },
    });
    return NextResponse.json(newSlide);
  } catch (error) {
    return handleApiError(error, "Create Hero Slide");
  }
}

// DELETE handler: permanently removes a hero slide by its ID. Admin only.
// Uses deleteMany to safely handle cases where the ID may not exist.
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.heroSlide.deleteMany({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Hero Slide");
  }
}

// PATCH handler: updates an existing hero slide. Admin only.
export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, ...data } = HeroSlidePatchSchema.parse(await request.json());

    if (!id) {
      return NextResponse.json({ error: "Slide ID is required" }, { status: 400 });
    }

    if (data.mediaUrl !== undefined && !isValidHeroMediaUrl(data.mediaUrl)) {
      return NextResponse.json(
        { error: "Media URL must be a full http(s):// link." },
        { status: 400 }
      );
    }
    if (data.ctaLink !== undefined && data.ctaLink !== null && !isValidHeroCtaHref(data.ctaLink)) {
      return NextResponse.json(
        { error: "Button link must be a relative route (/shop) or a full http(s):// URL." },
        { status: 400 }
      );
    }

    const updatedSlide = await prisma.heroSlide.update({
      where: { id },
      data: {
        ...(data.type !== undefined && { type: normalizeHeroSlideType(data.type) }),
        ...(data.mediaUrl !== undefined && { mediaUrl: data.mediaUrl.trim() }),
        ...(data.subtitle !== undefined && { subtitle: heroSubtitleOrEmpty(data.subtitle) }),
        ...(data.title !== undefined && { title: heroTitleOrEmpty(data.title) }),
        ...(data.ctaText !== undefined && { ctaText: heroCtaTextOrDefault(data.ctaText) }),
        ...(data.ctaLink !== undefined && { ctaLink: heroCtaLinkOrNull(data.ctaLink) || "/shop" }),
        ...(data.order !== undefined && { order: Number(data.order) }),
      },
    });

    return NextResponse.json(updatedSlide);
  } catch (error) {
    return handleApiError(error, "Update Hero Slide");
  }
}
