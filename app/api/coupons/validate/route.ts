// app/api/coupons/validate/route.ts
// This API endpoint validates a promo code for a given cart subtotal and
// optionally an email address. It checks if the coupon exists in the database,
// verifies that the cart subtotal meets the minimum requirement, and enforces
// a single-use policy per email address to prevent multiple redemptions.
// On success, it returns the calculated discount amount and a formatted label.

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const ValidateCouponSchema = z.object({
  code: z.string().min(1, "Please enter a promo code.").max(60),
  email: z.union([z.string().max(200).email("Invalid email address."), z.literal(""), z.null()]).optional(),
  subtotal: z.coerce.number().nonnegative("Invalid cart subtotal.").default(0),
});

export async function POST(request: NextRequest) {
  try {
    const limited = rateLimitResponse(await rateLimit(request, "login"));
    if (limited) return limited;

    const { code, email, subtotal } = ValidateCouponSchema.parse(await request.json());

    const cleanCode = code.trim().toUpperCase();
    const cleanEmail = email ? email.trim().toLowerCase() : null;

    // Look up the coupon in the database by its normalized code.
    const coupon = await prisma.coupon.findUnique({
      where: { code: cleanCode },
    });

    if (!coupon) {
      return NextResponse.json({ error: "Invalid promo coupon code." }, { status: 404 });
    }

    // Ensure the cart subtotal meets the coupon's minimum requirement.
    if (subtotal < coupon.minSubtotal) {
      return NextResponse.json(
        { error: `This coupon requires a minimum subtotal of $${coupon.minSubtotal}.` },
        { status: 400 }
      );
    }

    // Prevent a user from using the same coupon more than once.
    // This is enforced by checking for any existing non-cancelled, non-refunded
    // orders placed with the same email and coupon code.
    if (cleanEmail) {
      const priorOrder = await prisma.order.findFirst({
        where: {
          email: { equals: cleanEmail, mode: "insensitive" },
          couponCode: { equals: cleanCode, mode: "insensitive" },
          status: { notIn: ["Cancelled", "Refunded"] },
        },
      });

      if (priorOrder) {
        return NextResponse.json(
          { error: `You have already redeemed promo code "${cleanCode}" on a previous order.` },
          { status: 409 }
        );
      }
    }

    // Calculate the discount amount based on the discount type, capped at
    // the cart subtotal so a coupon can never discount more than is owed.
    let discountAmount = 0;
    if (coupon.discountType === "percentage") {
      discountAmount = Math.round(((subtotal || 0) * coupon.value) / 100);
    } else {
      discountAmount = coupon.value;
    }
    discountAmount = Math.max(0, Math.min(discountAmount, subtotal || 0));

    // Return the validation result including the discount details.
    return NextResponse.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      value: coupon.value,
      discountAmount,
      label: coupon.discountType === "percentage" ? `${coupon.code} (${coupon.value}% Off)` : `${coupon.code} ($${coupon.value} Flat Off)`,
    });
  } catch (error) {
    return handleApiError(error, "Validate Coupon Single-Use");
  }
}
