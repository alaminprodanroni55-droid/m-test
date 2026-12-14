// app/api/outlets/route.ts
// This API endpoint manages physical store outlets (flagship locations) for the
// Maison brand. It provides GET (public) to retrieve all outlets sorted by
// creation date, and POST, PATCH, DELETE endpoints restricted to admin users
// for managing outlet data. Default outlets are seeded when no outlets exist
// in the database.

import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

const OutletSchema = z.object({
  name: z.string().trim().min(1).max(200),
  city: z.string().trim().min(1).max(120),
  address: z.string().trim().min(1).max(500),
  phone: z.union([z.string().trim().max(40), z.null()]).optional(),
  lat: z.coerce.number().min(-90).max(90).default(0),
  lng: z.coerce.number().min(-180).max(180).default(0),
  enabled: z.boolean().optional(),
});

const OutletPatchSchema = OutletSchema.partial().and(
  z.object({ id: z.string().min(1).max(80) })
);

// Default outlet locations used to seed the database when no outlets are present.
// Each outlet includes name, city, address, phone, and geographical coordinates.
const DEFAULT_OUTLETS = [
  {
    name: "Maison Fifth Avenue",
    city: "New York",
    address: "725 5th Ave, New York, NY 10022",
    phone: "+1 (212) 555-0192",
    lat: 40.7635,
    lng: -73.9741,
    enabled: true,
  },
  {
    name: "Maison Bond Street",
    city: "London",
    address: "144 New Bond St, London W1S 2PF",
    phone: "+44 20 7946 0912",
    lat: 51.5118,
    lng: -0.1432,
    enabled: true,
  },
  {
    name: "Maison Rue Saint-Honoré",
    city: "Paris",
    address: "213 Rue Saint-Honoré, 75001 Paris",
    phone: "+33 1 42 68 55 00",
    lat: 48.8665,
    lng: 2.3278,
    enabled: true,
  },
  {
    name: "Maison Ginza Flagship",
    city: "Tokyo",
    address: "6-9-5 Ginza, Chuo-ku, Tokyo 104-0061",
    phone: "+81 3 5555 0143",
    lat: 35.6713,
    lng: 139.7651,
    enabled: true,
  },
  {
    name: "Maison Gulshan Atelier",
    city: "Dhaka",
    address: "Road 11, Block D, Gulshan 1, Dhaka 1212",
    phone: "+880 1700 000000",
    lat: 23.7925,
    lng: 90.4078,
    enabled: true,
  },
];

// GET handler: retrieves all outlets from the database, ordered by creation date.
// If no outlets exist, seeds the default outlets and returns them.
export async function GET() {
  try {
    let outlets = await prisma.storeOutlet.findMany({
      orderBy: { createdAt: "asc" },
    });

    if (outlets.length === 0) {
      await prisma.storeOutlet.createMany({
        data: DEFAULT_OUTLETS,
      });
      outlets = await prisma.storeOutlet.findMany({
        orderBy: { createdAt: "asc" },
      });
    }

    return NextResponse.json(outlets);
  } catch (error) {
    return handleApiError(error, "Fetch Outlets");
  }
}

// POST handler: creates a new outlet. Admin only.
// Accepts all outlet fields, with sensible defaults for optional values.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = OutletSchema.parse(await request.json());
    const newOutlet = await prisma.storeOutlet.create({
      data: {
        name: body.name,
        city: body.city,
        address: body.address,
        phone: body.phone || null,
        lat: body.lat,
        lng: body.lng,
        enabled: body.enabled !== false,
      },
    });

    revalidateTag("outlets");

    return NextResponse.json(newOutlet);
  } catch (error) {
    return handleApiError(error, "Create Outlet");
  }
}

// PATCH handler: updates an existing outlet by ID. Admin only.
// Accepts partial updates; only provided fields will be updated.
export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, ...data } = OutletPatchSchema.parse(await request.json());

    if (!id) {
      return NextResponse.json({ error: "Outlet ID is required" }, { status: 400 });
    }

    const updatedOutlet = await prisma.storeOutlet.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.city && { city: data.city }),
        ...(data.address && { address: data.address }),
        // An empty phone string is stored as null so PATCH matches the
        // POST behavior of leaving the field unset.
        ...(data.phone !== undefined && { phone: data.phone === "" ? null : data.phone }),
        ...(data.lat !== undefined && { lat: data.lat }),
        ...(data.lng !== undefined && { lng: data.lng }),
        ...(data.enabled !== undefined && { enabled: !!data.enabled }),
      },
    });

    revalidateTag("outlets");

    return NextResponse.json(updatedOutlet);
  } catch (error) {
    return handleApiError(error, "Update Outlet");
  }
}

// DELETE handler: permanently removes an outlet by ID. Admin only.
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Outlet ID required" }, { status: 400 });
    }

    await prisma.storeOutlet.delete({ where: { id } });

    revalidateTag("outlets");

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Outlet");
  }
}
