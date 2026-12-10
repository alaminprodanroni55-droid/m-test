// app/api/admin/settings/test-stripe/route.ts
import { requireAdmin } from "@/lib/api/requireAdmin";
//
// Admin-only smoke test for the Stripe credentials saved in the admin panel.
// Performs a harmless read API call with the resolved secret key so buyers
// can confirm their gateway configuration without a real charge.

import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/error-handler";
import { getPaymentGatewayConfig } from "@/lib/secure-settings";
import { getStripe } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const stripe = await getStripe();
    if (!stripe) {
      return NextResponse.json(
        { error: "No Stripe secret key configured. Save your key first." },
        { status: 400 }
      );
    }

    await stripe.customers.list({ limit: 1 });
    const config = await getPaymentGatewayConfig();
    const mode = config.stripeMode === "live" ? "LIVE" : "TEST";

    return NextResponse.json({
      ok: true,
      message: `✅ Stripe connected (${mode} mode). Checkout will use this key immediately.`,
    });
  } catch (error) {
    return handleApiError(error, "Test Stripe Connection");
  }
}
