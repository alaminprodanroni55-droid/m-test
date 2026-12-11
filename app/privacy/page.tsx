// app/privacy/page.tsx
// Server-rendered Privacy Policy page. Display copy and policy sections are
// admin-editable from the dashboard Page Manager (StoreSetting.privacyPageConfig,
// with bn/ar overrides from the central translations column) and fall back to
// the locale dictionary defaults, so the designed legal copy renders until an
// admin overrides it. Section bodies support {brand} and {email} placeholders.

import type { Metadata } from "next";
import React from "react";
import { cookies } from "next/headers";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { getServerTranslation } from "@/lib/server-i18n";
import {
  parsePrivacyPageConfig,
  resolvePrivacyField,
  localizePrivacySections,
  type PrivacySection,
} from "@/lib/privacy-page";

export const dynamic = "force-dynamic";

// Dynamic metadata generator resolving store name from cached database settings
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";

  return {
    title: `Privacy Policy | ${brandName}`,
    description: `${brandName} client privacy policy \u2014 256-bit encryption, data protection, and GDPR compliance.`,
  };
}

export default async function PrivacyPage() {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";
  const supportEmail = settings?.supportEmail || "support@example.com";
  const t = await getServerTranslation();
  const language = (await cookies()).get("maison_language")?.value || "en";

  const cfg = parsePrivacyPageConfig(settings?.privacyPageConfig);
  const kicker = resolvePrivacyField(settings, language, "privacyKicker", cfg.kicker, t("legal.privacy.kicker", "Privacy & Compliance Directory"));
  const title = resolvePrivacyField(settings, language, "privacyTitle", cfg.title, t("legal.privacy.title", "Privacy Policy"));

  // Sections resolve from the admin Page Manager config first (with bn/ar
  // overrides merged by index), then fall back to the four designed policy
  // sections from the locale dictionary.
  let sections: PrivacySection[];
  if (cfg.sections && cfg.sections.length > 0) {
    sections = localizePrivacySections(settings, language, cfg.sections);
  } else {
    sections = [1, 2, 3, 4].map((n) => ({
      title: t(`legal.privacy.s${n}Title`, `Section ${n}`),
      body: t(`legal.privacy.s${n}Body`, ""),
    }));
  }

  return (
    <main className="min-h-screen bg-[var(--bg)] pt-28 pb-20 font-sans text-left">
      <div className="max-w-4xl mx-auto px-6 md:px-12">
        
        {/* Page Header */}
        <header className="text-center mb-16 select-none">
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold">
            {kicker}
          </span>
          <h1 className="text-3xl md:text-5xl font-serif text-[var(--text)] font-normal tracking-wide">
            {title}
          </h1>
          <div className="w-12 h-0.5 bg-[var(--gold)] mt-4 mx-auto" aria-hidden="true" />
        </header>

        {/* Policy Content Card */}
        <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-10 shadow-sm space-y-8 text-xs text-[var(--muted)] leading-relaxed font-light">
          
          {sections.map((section, idx) => {
            const heading = (section.title || `Section ${idx + 1}`).replace("{brand}", brandName);
            // Bodies support the {email} placeholder (rendered as a mailto
            // link, preserving the designed concierge contact affordance) and
            // the {brand} placeholder.
            const bodyParts = (section.body || "").replace("{brand}", brandName).split("{email}");
            const isLast = idx === sections.length - 1;
            return (
              <section key={idx} className={`space-y-3 ${isLast ? "" : "border-b border-[var(--border)]/40 pb-6"}`}>
                <h2 className="font-serif text-base text-[var(--text)] font-semibold uppercase tracking-wider">
                  {heading}
                </h2>
                <p>
                  {bodyParts.map((part, i) => (
                    <React.Fragment key={i}>
                      {i > 0 && (
                        <a
                          href={`mailto:${supportEmail}`}
                          className="text-[var(--gold)] font-medium hover:underline focus:outline-none"
                        >
                          {supportEmail}
                        </a>
                      )}
                      {part}
                    </React.Fragment>
                  ))}
                </p>
              </section>
            );
          })}

        </div>
      </div>
    </main>
  );
}
