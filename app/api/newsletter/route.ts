// app/api/newsletter/route.ts
// This API endpoint handles newsletter subscription requests. It validates the
// provided email address, checks for existing subscriptions to prevent duplicates,
// creates a new subscriber record, and returns a promotional coupon code for
// the new subscriber. The coupon code is retrieved from store settings or
// falls back to a default "WELCOME10" discount.

import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { z } from "zod";

export const dynamic = "force-dynamic";
const DEFAULT_ID = "store-config-default";

// Strict email envelope for public subscribe requests.
const EmailSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

// POST handler: processes a newsletter subscription request.
// Expects an email in the request body. Validates format, prevents duplicate
// subscriptions, and returns the subscriber details along with a promotional
// coupon code (either from store settings or a default).
export async function POST(request: NextRequest) {
  try {
    const limited = rateLimitResponse(await rateLimit(request, "form"));
    if (limited) return limited;

    const { email } = EmailSchema.parse(await request.json());

    const cleanEmail = email.trim().toLowerCase();

    // Check for existing subscriber to avoid duplicates.
    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { email: cleanEmail },
    });

    if (existing) {
      return NextResponse.json(
        { error: "You are already a member of our VIP Circle." },
        { status: 409 }
      );
    }

    // Create the new subscriber record. A double-submit race can bypass the
    // findUnique pre-check above; the unique constraint then surfaces as P2002,
    // which must return the same friendly 409 instead of a generic error.
    let newSubscriber;
    try {
      newSubscriber = await prisma.newsletterSubscriber.create({
        data: { email: cleanEmail },
      });
    } catch (createError) {
      if ((createError as { code?: string })?.code === "P2002") {
        return NextResponse.json(
          { error: "You are already a member of our VIP Circle." },
          { status: 409 }
        );
      }
      throw createError;
    }

    // Retrieve the store setting to get the configured coupon code.
    const storeSetting = await prisma.storeSetting.findUnique({
      where: { id: DEFAULT_ID }
    });

    // An empty configured code means the admin disabled the voucher grant —
    // the subscription succeeds without a promo code.
    const configuredCode =
      typeof storeSetting?.newsletterCouponCode === "string"
        ? storeSetting.newsletterCouponCode.trim()
        : "";
    if (!configuredCode) {
      return NextResponse.json({
        success: true,
        subscriber: newSubscriber,
        promoCode: null,
        discountPercent: null,
      });
    }

    // Use the configured code or fallback to a default.
    const activePromoCode = configuredCode || "WELCOME10";

    // Ensure the coupon exists in the database; create it if missing.
    let coupon = await prisma.coupon.findUnique({
      where: { code: activePromoCode },
    });

    if (!coupon) {
      coupon = await prisma.coupon.create({
        data: {
          code: activePromoCode,
          discountType: "percentage",
          value: 10,
          minSubtotal: 0,
        },
      });
    }

    // Respond with success, the subscriber object, and the coupon details.
    return NextResponse.json({
      success: true,
      subscriber: newSubscriber,
      promoCode: coupon.code,
      discountPercent: coupon.discountType === "percentage" ? `${coupon.value}%` : `$${coupon.value}`,
    });
  } catch (error) {
    return handleApiError(error, "Subscribe Newsletter");
  }
}
