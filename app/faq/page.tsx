// app/faq/page.tsx
// This server component renders the FAQ page. It loads the admin-configured
// FAQ directory from the database and delegates the interactive accordion
// functionality to the client-side FAQClient component, which handles
// expandable Q&A sections.

import type { Metadata } from "next";
import FAQClient from "./FAQClient";
import type { FAQItem } from "@/components/FAQAccordion";
import { prisma } from "@/lib/prisma";
import { getCachedStoreSettings } from "@/lib/cachedData";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";

  return {
    title: `FAQ & Support | ${brandName}`,
    description: `Frequently asked questions \u2014 ${brandName} concierge, delivery, and returns directory.`,
  };
}

export default async function FAQPage() {
  let initialFaqs: FAQItem[] = [];

  try {
    // FAQs are only ever real admin-configured content — an empty or
    // unreachable database leaves the list empty and the page shows its
    // empty state instead of fabricated defaults.
    const fetchedFaqs = await prisma.faq.findMany({ orderBy: { order: "asc" } });
    if (fetchedFaqs && fetchedFaqs.length > 0) {
      initialFaqs = fetchedFaqs as unknown as FAQItem[];
    }
  } catch {
    initialFaqs = [];
  }

  return <FAQClient initialFaqs={initialFaqs} />;
}
