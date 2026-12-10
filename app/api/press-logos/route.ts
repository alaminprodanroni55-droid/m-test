// app/api/press-logos/route.ts
// This API endpoint manages the press logos displayed on the website's press
// or brand recognition section. It provides GET (public) to retrieve all press
// logos ordered by display order, and POST and DELETE endpoints restricted to
// admin users for content management. Default press logos are seeded when no
// logos exist in the database.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEMO_PRESS_LOGOS } from "@/lib/demoData";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

const PressLogoSchema = z.object({
  name: z.string().min(1).max(200),
  logoUrl: z.union([z.string().max(2000), z.null()]).optional(),
  linkUrl: z.union([z.string().max(2000), z.null()]).optional(),
  order: z.coerce.number().int().nonnegative().default(0),
});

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
// Accepts name, optional logoUrl, optional linkUrl, and order.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = PressLogoSchema.parse(await request.json());
    const newLogo = await prisma.pressLogo.create({
      data: {
        name: body.name,
        logoUrl: body.logoUrl || null,
        linkUrl: body.linkUrl || null,
        order: body.order,
      },
    });
    return NextResponse.json(newLogo);
  } catch (error) {
    return handleApiError(error, "Create Press Logo");
  }
}

// DELETE handler: permanently removes a press logo by its ID. Admin only.
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.pressLogo.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Press Logo");
  }
}
