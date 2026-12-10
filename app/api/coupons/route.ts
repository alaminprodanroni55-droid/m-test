// app/api/coupons/route.ts
// This API endpoint manages promotional coupons for the store. It provides
// full CRUD operations: GET (public) retrieves all coupons, seeding default
// coupons if none exist; POST, PATCH, and DELETE are restricted to admin users.
// All operations are validated using Zod schemas and Prisma for database access.

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CouponSchema } from "@/lib/validations";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

// Default coupon set to seed the database if no coupons exist.
const DEFAULT_COUPONS = [
  { code: "WELCOME10", discountType: "percentage", value: 10, minSubtotal: 0 },
  { code: "BLACKFRIDAY20", discountType: "percentage", value: 20, minSubtotal: 100 },
];

// GET handler: retrieves all coupons, ordered by creation date descending.
// If no coupons exist, seeds the default coupons and returns them.
export async function GET() {
  try {
    let coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });

    if (coupons.length === 0) {
      await prisma.coupon.createMany({ data: DEFAULT_COUPONS });
      coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
    }

    return NextResponse.json(coupons);
  } catch (error) {
    return handleApiError(error, "Fetch Coupons");
  }
}

// POST handler: creates a new coupon. Admin only.
// Validates input using CouponSchema (automatically uppercases the code).
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const validData = CouponSchema.parse(body);

    const newCoupon = await prisma.coupon.create({
      data: {
        code: validData.code,
        discountType: validData.discountType,
        value: validData.value,
        minSubtotal: validData.minSubtotal,
      },
    });

    return NextResponse.json(newCoupon);
  } catch (error) {
    return handleApiError(error, "Create Coupon");
  }
}

// PATCH handler: updates an existing coupon by ID. Admin only.
// Accepts partial updates; fields not provided remain unchanged.
export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, ...data } = body;

    if (!id) return NextResponse.json({ error: "Coupon ID required" }, { status: 400 });

    const updatedCoupon = await prisma.coupon.update({
      where: { id },
      data: {
        ...(data.code && { code: data.code.toUpperCase().trim() }),
        ...(data.discountType && { discountType: data.discountType }),
        ...(data.value !== undefined && { value: Number(data.value) }),
        ...(data.minSubtotal !== undefined && { minSubtotal: Number(data.minSubtotal) }),
      },
    });

    return NextResponse.json(updatedCoupon);
  } catch (error) {
    return handleApiError(error, "Update Coupon");
  }
}

// DELETE handler: permanently removes a coupon by ID. Admin only.
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.coupon.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Coupon");
  }
}
