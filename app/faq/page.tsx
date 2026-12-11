// app/faq/page.tsx
// This server component renders the FAQ page. It loads the admin-configured
// FAQ directory from the database and delegates the interactive accordion
// functionality to the client-side FAQClient component, which handles
// expandable Q&A sections. The page header resolves from the Page Manager
// config (with bn/ar translation overrides) and falls back to the locale
// dictionary defaults.

import type { Metadata } from "next";
import { cookies } from "next/headers";
import FAQClient from "./FAQClient";
import type { FAQItem } from "@/components/FAQAccordion";
import { prisma } from "@/lib/prisma";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { getServerTranslation } from "@/lib/server-i18n";
import { parseFaqPageConfig, resolveFaqField } from "@/lib/faq-page";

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
  const settings = await getCachedStoreSettings();
  const t = await getServerTranslation();
  const language = (await cookies()).get("maison_language")?.value || "en";

  const cfg = parseFaqPageConfig(settings?.faqPageConfig);
  const kicker = resolveFaqField(settings, language, "faqKicker", cfg.kicker, t("faq.kicker", "Frequently Asked Questions"));
  const title = resolveFaqField(settings, language, "faqTitle", cfg.title, t("faq.title", "Care & Support Directory"));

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

  return <FAQClient initialFaqs={initialFaqs} kicker={kicker} title={title} />;
}
