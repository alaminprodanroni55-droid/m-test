// app/wishlist/page.tsx
// This server component renders the wishlist page. It defines static metadata
// for SEO and delegates the interactive wishlist functionality to the client-side
// WishlistClient component, which handles displaying saved products and bulk
// operations like adding all items to the cart, sharing, and clearing the wishlist.

import type { Metadata } from "next";
import WishlistClient from "./WishlistClient";

export const dynamic = "force-dynamic";
import { getCachedStoreSettings } from "@/lib/cachedData";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";

  return {
    title: `My Wishlist | ${brandName}`,
    description: `Your private curated ${brandName} luxury wishlist.`,
  };
}

export default function WishlistPage() {
  return <WishlistClient />;
}
