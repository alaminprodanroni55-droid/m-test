// app/checkout/page.tsx
// Server component entry point for the boutique checkout flow.
// Configures dynamic SEO metadata with fault-tolerant database fallback
// and encapsulates the interactive client checkout controller inside a Suspense boundary.

export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutClient from "./CheckoutClient";
import { getCachedStoreSettings } from "@/lib/cachedData";

// Dynamic metadata generator with safe database fallback handling
export async function generateMetadata(): Promise<Metadata> {
  let brandName = "Atelier";

  try {
    const settings = await getCachedStoreSettings();
    if (settings?.storeName) {
      brandName = settings.storeName;
    }
  } catch (_error) {
    // Fail gracefully to default brand identity when the database is unreachable
  }

  return {
    title: `Secure Checkout | ${brandName}`,
    description: `Secure ${brandName} checkout — place your luxury order with guaranteed SSL encryption.`,
  };
}

export default function CheckoutPage() {
  return (
    // Suspense boundary handles client-side useSearchParams without hydration mismatches
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg)]" />}>
      <CheckoutClient />
    </Suspense>
  );
}
