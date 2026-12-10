// app/refund/page.tsx
export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { getServerTranslation } from "@/lib/server-i18n";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";

  return {
    title: `Refund & Return Policy | ${brandName}`,
    description: `${brandName} 14-day complimentary returns, exchanges, and refund guidelines.`,
  };
}

export default async function RefundPage() {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";
  const t = await getServerTranslation();

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-28 pb-20 font-sans text-left">
      <div className="max-w-4xl mx-auto px-6 md:px-12">
        <div className="text-center mb-16">
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold">
            {t("legal.refund.kicker", "Concierge Care")}
          </span>
          <h1 className="text-3xl md:text-5xl font-serif text-[var(--text)] font-normal tracking-wide">
            {t("legal.refund.title", "Refund & Return Policy")}
          </h1>
          <div className="w-12 h-0.5 bg-[var(--gold)] mt-4 mx-auto" />
        </div>

        <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-10 shadow-sm space-y-8 text-xs text-[var(--muted)] leading-relaxed font-light">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="font-serif text-base text-[var(--text)] font-semibold uppercase tracking-wider">
              {t("legal.refund.s1Title", "1. 14-Day Complimentary Returns")}
            </h2>
            <p>
              {t("legal.refund.s1Body", "{brand} offers complimentary return shipping within 14 days of order delivery. To qualify, items must be unworn, unwashed, undamaged, and bearing their unique serial registration tags in original packaging.").replace("{brand}", brandName)}
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3 border-t border-[var(--border)]/40 pt-6">
            <h2 className="font-serif text-base text-[var(--text)] font-semibold uppercase tracking-wider">
              {t("legal.refund.s2Title", "2. Non-Returnable Items")}
            </h2>
            <p>
              {t("legal.refund.s2Body", "Items customized with 24k gold leaf monogramming, custom Made-to-Measure (MTM) tailored garments, or final private clearance drops are final sale and non-refundable unless damaged upon arrival.")}
            </p>
          </section>

          {/* Section 3 */}
          <section className="space-y-3 border-t border-[var(--border)]/40 pt-6">
            <h2 className="font-serif text-base text-[var(--text)] font-semibold uppercase tracking-wider">
              {t("legal.refund.s3Title", "3. Return Process")}
            </h2>
            <p>
              {t("legal.refund.s3Body", "Navigate to your Account Dashboard under 'Orders', select the delivered item, and click 'Complimentary Return' to automatically summon a priority courier pickup.")}
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-3 border-t border-[var(--border)]/40 pt-6">
            <h2 className="font-serif text-base text-[var(--text)] font-semibold uppercase tracking-wider">
              {t("legal.refund.s4Title", "4. Refund Processing")}
            </h2>
            <p>
              {t("legal.refund.s4Body", "Once returned goods pass inspection at our certified {brand} ateliers, refunds will be credited back to your original payment method (Stripe or Wallet balance) within 3 to 5 business days.").replace("{brand}", brandName)}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
