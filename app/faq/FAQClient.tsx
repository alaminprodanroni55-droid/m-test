"use client";

// app/faq/FAQClient.tsx
// Client component that renders the Frequently Asked Questions (FAQ) directory.
// Displays an interactive accordion layout organized by concierge service categories.
// Dynamically resolves store brand name and currency symbol from the global store
// configuration for complete white-label versatility across any domain.

import { useState, useMemo } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";

interface FAQItem {
  q: string;
  a: string;
}

interface FAQCategory {
  category: string;
  items: FAQItem[];
}

export default function FAQClient() {
  const { storeSettings } = useProducts();
  const brandName = storeSettings?.storeName || "Atelier";
  const currency = storeSettings?.currencySymbol || "$";
  const { t } = useTranslation();

  // Dynamic FAQ directory resolving active store branding and currency
  const faqCategories: FAQCategory[] = useMemo(() => [
    {
      category: t("faq.categories.delivery", "Concierge & Delivery"),
      items: [
        {
          q: t("faq.delivery.q1", "Is worldwide insured delivery complimentary?"),
          a: t(
            "faq.delivery.a1",
            "Yes, {brand} provides complimentary worldwide insured express shipping on all qualifying orders exceeding {currency}150. For orders below {currency}150, standard shipping rates are calculated during checkout."
          ).replace("{brand}", brandName).replace("{currency}", currency),
        },
        {
          q: t("faq.delivery.q2", "How long does custom boutique shipping take?"),
          a: t("faq.delivery.a2", "Standard express delivery averages 2-3 business days within primary regions, and 4-6 business days for international transit."),
        },
      ],
    },
    {
      category: t("faq.categories.returns", "Easy Returns Directory"),
      items: [
        {
          q: t("faq.returns.q1", "What is your return/exchange policy?"),
          a: t("faq.returns.a1", "We offer easy complimentary return collections within 14 days of shipment arrival. All items must bear their unique registry tags and be returned in unworn, original packaging."),
        },
        {
          q: t("faq.returns.q2", "How do I book a complimentary return pickup?"),
          a: t("faq.returns.a2", "Navigate to your Account Dashboard under 'Orders', locate the delivered item, and select 'Complimentary Return' to automatically summon a courier agent."),
        },
      ],
    },
  ], [brandName, currency, t]);

  // Track active accordion item index: "categoryIndex-itemIndex"
  const [openIndex, setOpenIndex] = useState<string | null>("0-0");

  const toggle = (catIdx: number, itemIdx: number) => {
    const key = `${catIdx}-${itemIdx}`;
    setOpenIndex(openIndex === key ? null : key);
  };

  return (
    <main className="min-h-screen bg-[var(--bg)] pt-24 pb-16 font-sans text-left select-none">
      <div className="max-w-4xl mx-auto px-6">

        {/* Page Header */}
        <header className="text-center mb-16">
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold">
            {t("faq.kicker", "Frequently Asked Questions")}
          </span>
          <h1 className="text-3xl md:text-4xl font-normal font-serif text-[var(--text)] tracking-wide">
            {t("faq.title", "Care & Support Directory")}
          </h1>
          <div className="w-10 h-0.5 bg-[var(--gold)] mt-4 mx-auto" aria-hidden="true" />
        </header>

        {/* FAQ Categorized Accordion List */}
        <div className="flex flex-col gap-10">
          {faqCategories.map((cat, catIdx) => (
            <section key={catIdx} className="flex flex-col gap-4" aria-label={cat.category}>
              <h2 className="font-serif text-lg text-[var(--gold)] border-b border-[var(--border)] pb-2 uppercase tracking-wide">
                {cat.category}
              </h2>

              <div className="flex flex-col gap-3">
                {cat.items.map((item, itemIdx) => {
                  const isOpen = openIndex === `${catIdx}-${itemIdx}`;
                  return (
                    <div
                      key={itemIdx}
                      className="border border-[var(--border)] bg-[var(--card-bg)] rounded-xl overflow-hidden transition-all duration-300 shadow-xs"
                    >
                      <button
                        type="button"
                        onClick={() => toggle(catIdx, itemIdx)}
                        aria-expanded={isOpen}
                        className="w-full p-5 flex justify-between items-center text-xs uppercase tracking-wider font-semibold text-[var(--text)] text-left gap-4 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--gold)]"
                      >
                        <span className="flex items-center gap-2">
                          <HelpCircle size={14} className="text-[var(--gold)] flex-shrink-0" />
                          {item.q}
                        </span>
                        <ChevronDown
                          size={14}
                          className={`transform transition-transform text-[var(--gold)] flex-shrink-0 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {/* Expandable answer panel */}
                      {isOpen && (
                        <div className="px-5 pb-5 text-sm text-[var(--muted)] leading-relaxed border-t border-[var(--border)]/40 pt-3 animate-fadein font-light font-sans">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

      </div>
    </main>
  );
}
