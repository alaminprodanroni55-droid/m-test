// app/contact/page.tsx
// This server component renders the contact page. It fetches store settings
// from the database (using a cached retrieval function) and passes them as
// initial props to the client-side ContactClient component. Display copy
// resolves from the Page Manager config (with bn/ar translation overrides)
// and falls back to the locale dictionary defaults.

export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { cookies } from "next/headers";
import ContactClient from "./ContactClient";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { getServerTranslation } from "@/lib/server-i18n";
import { parseContactPageConfig, resolveContactField } from "@/lib/contact-page";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";

  return {
    title: `Contact & Correspondence | ${brandName}`,
    description: `Reach ${brandName} client services \u2014 boutique inquiries, orders, and private consultations.`,
  };
}

export default async function ContactPage() {
  // Fetch store settings from the database using the cached retrieval function
  // to minimize latency. This data is passed as a prop to the client component
  // for immediate rendering.
  let initialStoreSettings = null;
  try {
    const dbSettings = await getCachedStoreSettings();
    if (dbSettings) {
      // Serialize to a plain object to avoid potential Next.js serialization issues.
      initialStoreSettings = JSON.parse(JSON.stringify(dbSettings));
    }
  } catch (error) {
    console.error("Failed to pre-fetch store settings for contact page:", error);
  }

  const settings = await getCachedStoreSettings();
  const t = await getServerTranslation();
  const language = (await cookies()).get("maison_language")?.value || "en";
  const brandName = settings?.storeName || "Maison";

  // Display copy resolves from the admin Page Manager config first, then the
  // central bn/ar translations overrides, then the locale dictionary defaults.
  const cfg = parseContactPageConfig(settings?.contactPageConfig);
  const kicker = resolveContactField(settings, language, "contactKicker", cfg.kicker, t("contact.kicker", "Client Services & Support"));
  const title = resolveContactField(settings, language, "contactTitle", cfg.title, t("contact.title", "Boutique Correspondence"));
  const atelierHeading = resolveContactField(settings, language, "contactAtelierHeading", cfg.atelierHeading, t("contact.atelier", "{store} Atelier")).replace("{store}", brandName);
  const hoursValue = resolveContactField(settings, language, "contactHoursValue", cfg.hoursValue, t("contact.info.hoursValue", "Mon \u2013 Fri: 9:00 AM \u2013 6:00 PM EST"));
  const formTitle = resolveContactField(settings, language, "contactFormTitle", cfg.formTitle, t("contact.form.title", "Send Private Correspondence"));

  // Render the client component with the pre-fetched settings.
  return (
    <ContactClient
      initialStoreSettings={initialStoreSettings}
      kicker={kicker}
      title={title}
      atelierHeading={atelierHeading}
      hoursValue={hoursValue}
      formTitle={formTitle}
    />
  );
}
