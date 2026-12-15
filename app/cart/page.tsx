// app/cart/page.tsx
// Server entry for the deep-linkable shopping bag page. The drawer stays the
// primary surface; this page gives the same cart a shareable /cart URL for
// email campaigns, PWA shortcuts, and users who prefer a full page.

export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { CartPageView } from "@/components/cart/CartPageView";
import { getCachedStoreSettings } from "@/lib/cachedData";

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
    title: `Shopping Bag | ${brandName}`,
    description: `Review your ${brandName} shopping bag — bundles, savings, and secure checkout.`,
  };
}

export default function CartPage() {
  return <CartPageView />;
}
