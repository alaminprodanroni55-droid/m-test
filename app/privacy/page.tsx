// app/privacy/page.tsx
// Server-rendered page component for the store's Privacy Policy.
// Dynamically resolves store branding and support correspondence email from the
// cached database configuration for seamless white-label domain deployment.
// Formatted with semantic sections and high-contrast legal typography.

import type { Metadata } from "next";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { getServerTranslation } from "@/lib/server-i18n";

export const dynamic = "force-dynamic";

// Dynamic metadata generator resolving store name from cached database settings
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";

  return {
    title: `Privacy Policy | ${brandName}`,
    description: `${brandName} client privacy policy — 256-bit encryption, data protection, and GDPR compliance.`,
  };
}

export default async function PrivacyPage() {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";
  const supportEmail = settings?.supportEmail || "support@example.com";
  const t = await getServerTranslation();
  const privacyRightsParts = t("legal.privacy.s4Body", "You have the right to request access to, correction of, or complete erasure of your personal data stored in our database. Contact our concierge desk at {email} to submit a privacy request.").split("{email}");

  return (
    <main className="min-h-screen bg-[var(--bg)] pt-28 pb-20 font-sans text-left">
      <div className="max-w-4xl mx-auto px-6 md:px-12">
        
        {/* Page Header */}
        <header className="text-center mb-16 select-none">
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold">
            {t("legal.privacy.kicker", "Privacy & Compliance Directory")}
          </span>
          <h1 className="text-3xl md:text-5xl font-serif text-[var(--text)] font-normal tracking-wide">
            {t("legal.privacy.title", "Privacy Policy")}
          </h1>
          <div className="w-12 h-0.5 bg-[var(--gold)] mt-4 mx-auto" aria-hidden="true" />
        </header>

        {/* Policy Content Card */}
        <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-10 shadow-sm space-y-8 text-xs text-[var(--muted)] leading-relaxed font-light">
          
          {/* Section 1: Information Collection */}
          <section className="space-y-3">
            <h2 className="font-serif text-base text-[var(--text)] font-semibold uppercase tracking-wider">
              {t("legal.privacy.s1Title", "1. Information Collection")}
            </h2>
            <p>
              {t("legal.privacy.s1Body", "We collect personal details such as your name, email address, phone number, and shipping destination strictly to process orders, facilitate express concierge shipping, and provide tailored client support within the {brand} network.").replace("{brand}", brandName)}
            </p>
          </section>

          {/* Section 2: Payment Security */}
          <section className="space-y-3 border-t border-[var(--border)]/40 pt-6">
            <h2 className="font-serif text-base text-[var(--text)] font-semibold uppercase tracking-wider">
              {t("legal.privacy.s2Title", "2. Payment Security & Encryption")}
            </h2>
            <p>
              {t("legal.privacy.s2Body", "All transactions are protected with 256-bit SSL encryption. We do not store sensitive credit card numbers or CVV codes on our servers; payment authentication is processed directly by PCI-DSS certified gateways such as Stripe.")}
            </p>
          </section>

          {/* Section 3: Data Sharing & Privacy */}
          <section className="space-y-3 border-t border-[var(--border)]/40 pt-6">
            <h2 className="font-serif text-base text-[var(--text)] font-semibold uppercase tracking-wider">
              {t("legal.privacy.s3Title", "3. Data Sharing & Privacy")}
            </h2>
            <p>
              {t("legal.privacy.s3Body", "Your private information will never be sold, rented, or traded to third-party advertisers. Data is shared exclusively with necessary logistics partners (e.g., DHL Express, FedEx) solely for dispatch purposes.")}
            </p>
          </section>

          {/* Section 4: Customer Rights (GDPR & CCPA) */}
          <section className="space-y-3 border-t border-[var(--border)]/40 pt-6">
            <h2 className="font-serif text-base text-[var(--text)] font-semibold uppercase tracking-wider">
              {t("legal.privacy.s4Title", "4. Your Rights (GDPR & CCPA)")}
            </h2>
            <p>
              {privacyRightsParts[0]}
              <a
                href={`mailto:${supportEmail}`}
                className="text-[var(--gold)] font-medium hover:underline focus:outline-none"
              >
                {supportEmail}
              </a>{" "}
              {privacyRightsParts[1] || ""}
            </p>
          </section>

        </div>
      </div>
    </main>
  );
}
