// app/api/checkout/stripe/route.ts
//
// Creates a Stripe Checkout session for the current cart.
// The cart total is always recalculated server-side — the client-supplied
// amount is never trusted. If the Stripe key is missing, the route falls
// back to Demo Mode so local development still works.

import { NextResponse, type NextRequest } from "next/server";
import { StripeCheckoutSchema } from "@/lib/validations";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { validateAndCalculateOrder } from "@/lib/orderValidation";
import { resolveStripeCurrencyDetails, getLiveExchangeRate } from "@/lib/currency";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const limited = rateLimitResponse(await rateLimit(request, "checkout"));
    if (limited) return limited;

    const { 
      orderItems, email, name, phone, address, city, postcode, currencySymbol,
      isEmi, emiBank, emiTenure, monthlyAmount, couponCode, regionId, walletCreditsUsed
    } = StripeCheckoutSchema.parse(await request.json());

    // Demo mode keeps the checkout UI usable without Stripe credentials.
    const stripe = await getStripe();
    if (!stripe) {
      return NextResponse.json(
        { isDemo: true, message: "Stripe API Key is not configured. Running in Demo Mode." },
        { status: 200 }
      );
    }

    // 1. Recalculate prices, discounts, shipping and tax on the server.
    const validationResult = await validateAndCalculateOrder({
      items: orderItems,
      couponCode,
      regionId,
      walletCreditsUsed: Number(walletCreditsUsed || 0),
      userEmail: email || undefined,
    });

    // 2. Reject tampered or invalid carts before touching Stripe.
    if (!validationResult.isValid) {
      return NextResponse.json(
        { error: validationResult.errorMessage || "Order validation failed." },
        { status: 400 }
      );
    }

    const finalChargeTotal = validationResult.verifiedTotal;

    const storeSetting = await prisma.storeSetting.findUnique({
      where: { id: "store-config-default" },
    });
    const storeName = storeSetting?.storeName || "Store";

    // Prefer the request origin so success/cancel URLs point back to the
    // correct deployment; fall back to NEXTAUTH_URL or localhost.
    const origin =
      request.headers.get("origin") ||
      request.headers.get("referer")?.replace(/\/$/, "") ||
      process.env.NEXTAUTH_URL ||
      "http://localhost:3000";

    const targetCurrency = storeSetting?.currencyCode || currencySymbol || "USD";
    const { isoCode, multiplier } = resolveStripeCurrencyDetails(targetCurrency);

    // Live FX conversion can be disabled from settings for offline/stable pricing.
    const autoConvert = storeSetting?.autoConvertRates !== false;
    const currentRate = autoConvert ? await getLiveExchangeRate(isoCode) : 1.0;

    const finalConvertedTotal = Number((finalChargeTotal * currentRate).toFixed(2));

    if (finalConvertedTotal <= 0) {
      return NextResponse.json(
        { error: "Invalid total amount for checkout session." },
        { status: 400 }
      );
    }

    // Stripe wants the amount in the currency's smallest unit (cents, paisa, etc.).
    const unitAmount = Math.round(finalConvertedTotal * multiplier);

    const productName = isEmi 
      ? `${storeName} Order (${emiBank || "Bank"} ${emiTenure || 6}-Month EMI Plan)`
      : `${storeName} Order`;

    // 3. Metadata has a 500-char limit per value, so line items are packed
    // into fixed-size chunks instead of one giant JSON blob.
    const metadataPayload: Record<string, string> = {
      patronName: (name || "Valued Customer").slice(0, 100),
      email: (email || "customer@example.com").slice(0, 100),
      phone: (phone || "").slice(0, 50),
      address: (address || "").slice(0, 180),
      city: (city || "").slice(0, 80),
      postcode: (postcode || "").slice(0, 30),
      total: String(finalConvertedTotal),
      baseUsdTotal: String(finalChargeTotal),
      appliedExchangeRate: String(currentRate),
      currency: isoCode.toUpperCase(),
      couponCode: (couponCode || "").slice(0, 40),
      discountAmount: String(validationResult.discountAmount || 0),
      shippingCost: String(validationResult.shippingCost || 0),
      taxCost: String(validationResult.taxCost || 0),
      walletCreditsDeducted: String(validationResult.walletDeduction || 0),
      paymentType: isEmi ? "AUTOMATED_BANK_EMI" : "STANDARD_CARD",
      emiBank: (emiBank || "Standard Bank").slice(0, 80),
      emiTenure: String(emiTenure || 6),
      monthlyAmount: String(monthlyAmount || 0),
    };

    // Pack the verified items into chunks of 4, one metadata key per chunk.
    // Includes 'g' flag to preserve promotional free gift status.
    const CHUNK_SIZE = 4;
    for (let i = 0; i < validationResult.verifiedItemsList.length; i += CHUNK_SIZE) {
      const slice = validationResult.verifiedItemsList.slice(i, i + CHUNK_SIZE).map((item) => ({
        id: item.id,
        q: item.quantity,
        c: (item.color || "Default").slice(0, 14),
        s: (item.size || "Standard").slice(0, 14),
        g: item.isFreeGift ? 1 : 0,
      }));
      metadataPayload[`items_${Math.floor(i / CHUNK_SIZE)}`] = JSON.stringify(slice);
    }

    // 4. Open the Stripe Checkout session.
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: email || undefined,
      line_items: [
        {
          price_data: {
            currency: isoCode,
            product_data: {
              name: productName,
              description: `Ordered Items: ${validationResult.verifiedItemsList.length} Piece(s) — Guaranteed 256-Bit SSL Checkout`,
            },
            unit_amount: unitAmount,
          },
          quantity: 1,
        },
      ],
      metadata: metadataPayload,
      success_url: `${origin}/api/checkout/stripe/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout?canceled=true`,
    });

    return NextResponse.json({ isDemo: false, url: session.url });
  } catch (error) {
    return handleApiError(error, "Stripe Checkout");
  }
}
