// lib/stripe.ts
// Lazy Stripe SDK resolver for server-side payment processing. Credentials
// come from the admin-panel payment settings (encrypted in the database) and
// fall back to the STRIPE_SECRET_KEY environment variable, so a buyer can
// switch keys without redeploying. Returns null when unconfigured, matching
// the previous behaviour callers rely on for Demo Mode checkout.

import Stripe from "stripe";
import { getPaymentGatewayConfig } from "@/lib/secure-settings";

let cachedKey: string | null = null;
let cachedClient: Stripe | null = null;

export async function getStripe(): Promise<Stripe | null> {
  try {
    const config = await getPaymentGatewayConfig();
    const secretKey = config.stripeSecretKey;
    if (!secretKey) return null;
    if (!cachedClient || cachedKey !== secretKey) {
      cachedClient = new Stripe(secretKey, { apiVersion: Stripe.API_VERSION });
      cachedKey = secretKey;
    }
    return cachedClient;
  } catch (error) {
    console.warn("[stripe] Failed to resolve payment gateway config:", error);
    return null;
  }
}
