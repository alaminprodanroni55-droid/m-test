// app/api/webhooks/stripe/route.ts
// This endpoint handles Stripe webhook events for payment processing and order
// settlement. It verifies the incoming request using the Stripe webhook secret,
// then processes events such as checkout.session.completed and
// checkout.session.async_payment_succeeded by calling the centralized settlement
// function. The webhook runs asynchronously in the background and is crucial
// for reliably finalizing orders even if the user does not return to the
// success page.

import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { getStripe } from "@/lib/stripe";
import { getPaymentGatewayConfig } from "@/lib/secure-settings";
import { settleStripeOrder } from "@/lib/stripeSettlement";
import { handleApiError } from "@/lib/error-handler";
import type Stripe from "stripe";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  // If Stripe is not configured, we cannot process webhooks.
  const stripe = await getStripe();
  if (!stripe) {
    return NextResponse.json({ error: "Stripe client not initialized." }, { status: 500 });
  }

  const gatewayConfig = await getPaymentGatewayConfig();
  const webhookSecret = gatewayConfig.stripeWebhookSecret;
  if (!webhookSecret) {
    console.error("STRIPE_WEBHOOK_SECRET is missing in environment variables!");
    return NextResponse.json({ error: "Webhook secret is not configured." }, { status: 500 });
  }

  try {
    const rawBody = await request.text();
    const headersList = await headers();
    const signature = headersList.get("stripe-signature");

    if (!signature) {
      return NextResponse.json({ error: "Missing stripe-signature header." }, { status: 400 });
    }

    // Verify the webhook signature to ensure the request is genuinely from Stripe.
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`Webhook signature verification failed: ${msg}`);
      return NextResponse.json({ error: `Webhook Error: ${msg}` }, { status: 400 });
    }

    // Handle the relevant event types.
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;
        // Settle the order using the session data (creates the order in the database).
        await settleStripeOrder(session);
        break;
      }

      case "checkout.session.async_payment_failed": {
        const session = event.data.object as Stripe.Checkout.Session;
        console.warn(`Payment failed for session: ${session.id}`);
        // Optionally, update order status to "Payment Failed" or notify admin.
        break;
      }

      default:
        // For unhandled event types, we simply acknowledge the receipt.
        break;
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error: unknown) {
    return handleApiError(error, "Stripe Webhook Event");
  }
}
