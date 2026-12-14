// app/api/shipping-zones/route.ts
// API route controller managing regional shipping tariffs, tax rates, and delivery estimates.
// Features automatic fallback to pre-compiled demo shipping zones when database is unreachable.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";
import { DEMO_SHIPPING_ZONES } from "@/lib/demoData";

export const dynamic = "force-dynamic";

const ShippingZoneObjectSchema = z.object({
  regionName: z.string().trim().min(1).max(120),
  taxRate: z.coerce.number().nonnegative().max(100),
  shippingCharge: z.coerce.number().nonnegative(),
  deliveryDaysMin: z.coerce.number().int().nonnegative().default(2),
  deliveryDaysMax: z.coerce.number().int().nonnegative().default(3),
});

const ShippingZoneSchema = ShippingZoneObjectSchema.refine(
  (data) => data.deliveryDaysMax >= data.deliveryDaysMin,
  {
    message: "deliveryDaysMax must be greater than or equal to deliveryDaysMin",
    path: ["deliveryDaysMax"],
  }
);

const ShippingZonePatchSchema = z
  .object({
    id: z.string().min(1).max(80),
    regionName: z.string().trim().min(1).max(120).optional(),
    taxRate: z.coerce.number().nonnegative().max(100).optional(),
    shippingCharge: z.coerce.number().nonnegative().optional(),
    deliveryDaysMin: z.coerce.number().int().nonnegative().optional(),
    deliveryDaysMax: z.coerce.number().int().nonnegative().optional(),
  })
  .refine(
    (data) =>
      data.deliveryDaysMin === undefined ||
      data.deliveryDaysMax === undefined ||
      data.deliveryDaysMax >= data.deliveryDaysMin,
    {
      message: "deliveryDaysMax must be greater than or equal to deliveryDaysMin",
      path: ["deliveryDaysMax"],
    }
  );

// GET handler: retrieves all configured shipping zones or falls back to demo zones
export async function GET() {
  try {
    const zones = await prisma.shippingZone.findMany({
      orderBy: { createdAt: "asc" }
    });

    if (!zones || zones.length === 0) {
      return NextResponse.json(DEMO_SHIPPING_ZONES);
    }

    return NextResponse.json(zones);
  } catch (_error) {
    // Graceful fallback during database absence or configuration latency
    return NextResponse.json(DEMO_SHIPPING_ZONES);
  }
}

// POST handler: registers a new geographical shipping zone (Admin only)
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = ShippingZoneSchema.parse(await request.json());
    const newZone = await prisma.shippingZone.create({
      data: body,
    });
    return NextResponse.json(newZone);
  } catch (error) {
    return handleApiError(error, "Create Shipping Zone");
  }
}

// PATCH handler: updates existing regional shipping zone properties (Admin only)
export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, ...data } = ShippingZonePatchSchema.parse(await request.json());
    const updated = await prisma.shippingZone.update({
      where: { id },
      data: {
        ...(data.regionName && { regionName: data.regionName }),
        ...(data.taxRate !== undefined && { taxRate: data.taxRate }),
        ...(data.shippingCharge !== undefined && { shippingCharge: data.shippingCharge }),
        ...(data.deliveryDaysMin !== undefined && { deliveryDaysMin: data.deliveryDaysMin }),
        ...(data.deliveryDaysMax !== undefined && { deliveryDaysMax: data.deliveryDaysMax }),
      }
    });
    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error, "Update Shipping Zone");
  }
}

// DELETE handler: removes a regional zone by ID (Protected against deleting default zone)
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id || id === "zone-default") {
      return NextResponse.json({ error: "Cannot delete default zone" }, { status: 400 });
    }

    await prisma.shippingZone.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Shipping Zone");
  }
}
