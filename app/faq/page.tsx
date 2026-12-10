// app/faq/page.tsx
// This server component renders the FAQ page. It defines static metadata for SEO
// and delegates the interactive accordion functionality to the client-side
// FAQClient component, which handles expandable Q&A sections.

import type { Metadata } from "next";
import FAQClient from "./FAQClient";
import { getCachedStoreSettings } from "@/lib/cachedData";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";

  return {
    title: `FAQ & Support | ${brandName}`,
    description: `Frequently asked questions — ${brandName} concierge, delivery, and returns directory.`,
  };
}

export default function FAQPage() {
  return <FAQClient />;
}
