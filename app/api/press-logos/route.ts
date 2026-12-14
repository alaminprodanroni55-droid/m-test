// app/api/press-logos/route.ts
// This API endpoint manages the press logos displayed on the website's press
// or brand recognition section. It provides GET (public) to retrieve all press
// logos ordered by display order, and POST, PATCH, and DELETE endpoints
// restricted to admin users for content management. Default press logos are
// seeded when no logos exist in the database. Unsafe logo/link URLs and an
// unbounded partner count are rejected.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEMO_PRESS_LOGOS } from "@/lib/demoData";
import { handleApiError } from "@/lib/error-handler";
import {
  MAX_PRESS_LOGOS,
  isValidPressLinkUrl,
  isValidPressLogoUrl,
  pressNameOrEmpty,
  pressUrlOrNull,
} from "@/lib/press-logos";

export const dynamic = "force-dynamic";

const PressLogoSchema = z.object({
  name: z.string().min(1).max(200),
  logoUrl: z.union([z.string().max(2000), z.null()]).optional(),
  linkUrl: z.union([z.string().max(2000), z.null()]).optional(),
  order: z.coerce.number().int().nonnegative().default(0),
});

const PressLogoPatchSchema = PressLogoSchema.partial()
  .extend({
    name: z.string().min(1).max(200).optional(),
    logoUrl: z.union([z.string().max(2000), z.null()]).optional(),
    linkUrl: z.union([z.string().max(2000), z.null()]).optional(),
  })
  .and(z.object({ id: z.string().min(1).max(80) }));

// GET handler: retrieves all press logos from the database, ordered by display
// position (order field ascending). If no logos exist, seeds the default logos
// and returns them.
export async function GET() {
  try {
    let logos = await prisma.pressLogo.findMany({
      orderBy: { order: "asc" },
    });

    // Seed default logos if the collection is empty.
    if (logos.length === 0) {
      await prisma.pressLogo.createMany({
        data: DEMO_PRESS_LOGOS.map(({ id: _id, ...item }) => item),
      });
      logos = await prisma.pressLogo.findMany({ orderBy: { order: "asc" } });
    }

    return NextResponse.json(logos);
  } catch (_error) {
    // Return centralized demo press partners when database is unreachable
    return NextResponse.json(DEMO_PRESS_LOGOS);
  }
}

// POST handler: creates a new press logo entry. Admin only.
// Accepts name, optional logoUrl, optional linkUrl, and order. Unsafe URLs
// and entries beyond the partner cap are rejected with a 400.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = PressLogoSchema.parse(await request.json());

    if (body.logoUrl && !isValidPressLogoUrl(body.logoUrl)) {
      return NextResponse.json(
        { error: "Logo URL must be a full http(s):// link." },
        { status: 400 }
      );
    }
    if (!isValidPressLinkUrl(body.linkUrl ?? null)) {
      return NextResponse.json(
        { error: "Redirect link must be a relative route (/shop) or a full http(s):// URL." },
        { status: 400 }
      );
    }

    const existingCount = await prisma.pressLogo.count();
    if (existingCount >= MAX_PRESS_LOGOS) {
      return NextResponse.json(
        { error: `Press partner limit reached (${MAX_PRESS_LOGOS}). Delete a partner first.` },
        { status: 400 }
      );
    }

    const newLogo = await prisma.pressLogo.create({
      data: {
        name: pressNameOrEmpty(body.name),
        logoUrl: pressUrlOrNull(body.logoUrl ?? null),
        linkUrl: pressUrlOrNull(body.linkUrl ?? null),
        order: body.order,
      },
    });
    return NextResponse.json(newLogo);
  } catch (error) {
    return handleApiError(error, "Create Press Logo");
  }
}

// DELETE handler: permanently removes a press logo by its ID. Admin only.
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

    await prisma.pressLogo.deleteMany({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Press Logo");
  }
}

// PATCH handler: updates an existing press logo. Admin only. Powers both
// inline edits (name, logoUrl, linkUrl) and the reorder order swaps.
export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, ...data } = PressLogoPatchSchema.parse(await request.json());

    if (!id) {
      return NextResponse.json({ error: "Press partner ID is required" }, { status: 400 });
    }

    if (data.logoUrl !== undefined && data.logoUrl !== null && !isValidPressLogoUrl(data.logoUrl)) {
      return NextResponse.json(
        { error: "Logo URL must be a full http(s):// link." },
        { status: 400 }
      );
    }
    if (data.linkUrl !== undefined && data.linkUrl !== null && !isValidPressLinkUrl(data.linkUrl)) {
      return NextResponse.json(
        { error: "Redirect link must be a relative route (/shop) or a full http(s):// URL." },
        { status: 400 }
      );
    }

    const updatedLogo = await prisma.pressLogo.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: pressNameOrEmpty(data.name) }),
        ...(data.logoUrl !== undefined && { logoUrl: pressUrlOrNull(data.logoUrl) }),
        ...(data.linkUrl !== undefined && { linkUrl: pressUrlOrNull(data.linkUrl) }),
        ...(data.order !== undefined && { order: Number(data.order) }),
      },
    });

    return NextResponse.json(updatedLogo);
  } catch (error) {
    return handleApiError(error, "Update Press Logo");
  }
}
