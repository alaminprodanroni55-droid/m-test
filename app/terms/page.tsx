// app/terms/page.tsx
export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { getServerTranslation } from "@/lib/server-i18n";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";

  return {
    title: `Terms of Service | ${brandName}`,
    description: `${brandName} Ateliers legal directory — terms of service, governance, and client agreements.`,
  };
}

export default async function TermsPage() {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";
  const currency = settings?.currencySymbol || "$";
  const t = await getServerTranslation();

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-28 pb-20 font-sans text-left">
      <div className="max-w-4xl mx-auto px-6 md:px-12">
        <div className="text-center mb-16">
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold">
            {t("legal.terms.kicker", "Legal Directory")}
          </span>
          <h1 className="text-3xl md:text-5xl font-serif text-[var(--text)] font-normal tracking-wide">
            {t("legal.terms.title", "Terms of Service")}
          </h1>
          <div className="w-12 h-0.5 bg-[var(--gold)] mt-4 mx-auto" />
        </div>

        <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-10 shadow-sm space-y-8 text-xs text-[var(--muted)] leading-relaxed font-light">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="font-serif text-base text-[var(--text)] font-semibold uppercase tracking-wider">
              {t("legal.terms.s1Title", "1. General Overview")}
            </h2>
            <p>
              {t("legal.terms.s1Body", "Welcome to {brand}. By accessing or purchasing from our private directory, you agree to be bound by these Terms of Service. Please read them carefully before finalizing any transaction inside our ateliers.").replace("{brand}", brandName)}
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3 border-t border-[var(--border)]/40 pt-6">
            <h2 className="font-serif text-base text-[var(--text)] font-semibold uppercase tracking-wider">
              {t("legal.terms.s2Title", "2. Intellectual Property")}
            </h2>
            <p>
              {t("legal.terms.s2Body", "All content, imagery, design systems, bespoke monogramming tools, and editorial material on this site are the exclusive property of {brand} Ateliers and are protected by international copyright laws.").replace("{brand}", brandName)}
            </p>
          </section>

          {/* Section 3 */}
          <section className="space-y-3 border-t border-[var(--border)]/40 pt-6">
            <h2 className="font-serif text-base text-[var(--text)] font-semibold uppercase tracking-wider">
              {t("legal.terms.s3Title", "3. Pricing & Inventory Availability")}
            </h2>
            <p>
              {t("legal.terms.s3Body", "All drops are produced in limited quantities. Prices are displayed in {currency} and are subject to change without prior notice. {brand} reserves the right to cancel or adjust orders in the event of pricing errors or inventory stockouts.").replace("{currency}", currency).replace("{brand}", brandName)}
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-3 border-t border-[var(--border)]/40 pt-6">
            <h2 className="font-serif text-base text-[var(--text)] font-semibold uppercase tracking-wider">
              {t("legal.terms.s4Title", "4. Bespoke & Customization Policy")}
            </h2>
            <p>
              {t("legal.terms.s4Body", "Customizations including 24k gold leaf monogramming and Made-to-Measure (MTM) tailoring are processed according to client specifications. Once an order enters production, customized items cannot be modified or canceled.")}
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-3 border-t border-[var(--border)]/40 pt-6">
            <h2 className="font-serif text-base text-[var(--text)] font-semibold uppercase tracking-wider">
              {t("legal.terms.s5Title", "5. Limitation of Liability")}
            </h2>
            <p>
              {t("legal.terms.s5Body", "{brand} shall not be liable for any indirect, incidental, or consequential damages resulting from the use of our services or goods beyond the monetary value of the purchased product.").replace("{brand}", brandName)}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
