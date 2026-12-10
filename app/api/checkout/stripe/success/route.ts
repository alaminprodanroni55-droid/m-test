// app/api/checkout/stripe/success/route.ts
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getStripe } from "@/lib/stripe";
import { authOptions } from "@/lib/auth";
import { settleStripeOrder } from "@/lib/stripeSettlement";
import "@/lib/error-handler";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("session_id");

  // Determine accurate production origin dynamically
  const urlObj = new URL(request.url);
  const origin =
    urlObj.origin ||
    process.env.NEXTAUTH_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";

  try {
    const stripe = await getStripe();
    if (!sessionId || !stripe) {
      return NextResponse.redirect(`${origin}/checkout?success=true`);
    }

    let settledOrder: { id: string } | null = null;

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    // Verify whether session is either paid or complete
    if (session && (session.payment_status === "paid" || session.status === "complete")) {
      // Ownership binding: only the payer (signed in with the checkout email)
      // or an admin may trigger settlement from this route. Anonymous visitors
      // are redirected without settling — the Stripe webhook settles those.
      const caller = await getServerSession(authOptions);
      const callerEmail = caller?.user?.email?.trim().toLowerCase() || null;
      const payerEmail =
        (session.customer_details?.email || session.metadata?.email || "")
          .trim()
          .toLowerCase() || null;
      const isOwner =
        Boolean(callerEmail) && Boolean(payerEmail) && callerEmail === payerEmail;
      const isAdmin = caller?.user?.role === "admin";

      if (isOwner || isAdmin) {
        settledOrder = await settleStripeOrder(session);
      } else {
        console.warn(
          `[Stripe Success] Settlement skipped for session ${sessionId}: caller is not bound to this checkout session`
        );
      }
    } else {
      console.warn(`[Stripe Success] Session retrieved but not settled: status=${session?.status}, payment_status=${session?.payment_status}`);
    }

    // Pass the canonical order ID back to the checkout so the confirmation
    // screen and the purchase analytics quote the real database record.
    if (settledOrder) {
      return NextResponse.redirect(`${origin}/checkout?success=true&oid=${encodeURIComponent(settledOrder.id)}`);
    }
    return NextResponse.redirect(`${origin}/checkout?success=true&sid=${encodeURIComponent(sessionId)}`);
  } catch (error) {
    console.error("🚨 [Stripe Success Settlement Exception]:", error);
    return NextResponse.redirect(`${origin}/checkout?success=true`);
  }
}
