"use client";

// app/faq/FAQClient.tsx
// Client component that renders the Frequently Asked Questions (FAQ) directory.
// It renders only real admin-configured FAQs (managed from the admin FAQ tab
// via /api/faq), localized per language through the row's translations
// override. Nothing is ever seeded or fabricated for the storefront — when no
// FAQs are configured the page shows its designed empty state.

import { useState, useEffect, useMemo, useCallback } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { localizeText } from "@/lib/i18n-content";
import { stringifyJsonLd } from "@/lib/json-ld";
import type { FAQItem } from "@/components/FAQAccordion";

interface FAQClientProps {
  initialFaqs?: FAQItem[];
  kicker?: string;
  title?: string;
}

export default function FAQClient({ initialFaqs, kicker, title }: FAQClientProps) {
  const { t, language } = useTranslation();

  // Admin-configured FAQs only — no fabricated defaults; the live API fetch
  // refreshes configured FAQs after mount so admin edits appear on navigation.
  const [items, setItems] = useState<FAQItem[]>(() =>
    initialFaqs && initialFaqs.length > 0 ? initialFaqs : []
  );

  // Track the expanded accordion item by its stable admin-configured id,
  // defaulting to the first question.
  const [openId, setOpenId] = useState<string | null>(
    () => initialFaqs?.[0]?.id ?? null
  );

  // Sync with server-provided initial data.
  useEffect(() => {
    if (initialFaqs && initialFaqs.length > 0) {
      setItems(initialFaqs);
      setOpenId((prev) => prev ?? initialFaqs[0].id);
    }
  }, [initialFaqs]);

  // Background fetch to keep FAQ data fresh.
  useEffect(() => {
    const fetchFaqs = async () => {
      try {
        const res = await fetch("/api/faq");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setItems(data);
          }
        }
      } catch {
        // Server-rendered initial FAQs stay visible on transient failures.
      }
    };

    void fetchFaqs();
  }, []);

  // Resolves each FAQ's display texts (question and answer) from the row's
  // translations override, falling back to the base admin text.
  const localizeFaq = useCallback(
    (item: FAQItem): FAQItem => ({
      ...item,
      question: localizeText(item, language, "question", item.question),
      answer: localizeText(item, language, "answer", item.answer),
    }),
    [language]
  );

  const localizedItems = useMemo(() => items.map(localizeFaq), [items, localizeFaq]);

  // Builds JSON-LD schema for Google's FAQPage rich results.
  const faqSchemaJsonLd = useMemo(() => {
    if (localizedItems.length === 0) return null;
    return {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: localizedItems.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    };
  }, [localizedItems]);

  const toggle = (id: string) => {
    setOpenId(openId === id ? null : id);
  };

  return (
    <main className="min-h-screen bg-[var(--bg)] pt-24 pb-16 font-sans text-left select-none">
      <div className="max-w-4xl mx-auto px-6">

        {/* Page Header */}
        <header className="text-center mb-16">
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold">
            {kicker || t("faq.kicker", "Frequently Asked Questions")}
          </span>
          <h1 className="text-3xl md:text-4xl font-normal font-serif text-[var(--text)] tracking-wide">
            {title || t("faq.title", "Care & Support Directory")}
          </h1>
          <div className="luxe-hairline w-10 mt-4 mx-auto" aria-hidden="true" />
        </header>

        {/* Google SEO rich snippet injection */}
        {faqSchemaJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: stringifyJsonLd(faqSchemaJsonLd) }}
          />
        )}

        {/* Admin-configured FAQ Accordion List */}
        {localizedItems.length === 0 ? (
          <div className="text-center py-16 text-xs text-[var(--muted)] border border-dashed border-[var(--border)] rounded-2xl">
            {t("faq.empty", "No questions have been published yet. Please check back soon.")}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {localizedItems.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div
                  key={item.id}
                  className="border border-[var(--border)] bg-[var(--card-bg)] rounded-xl overflow-hidden transition-all duration-300 shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => toggle(item.id)}
                    aria-expanded={isOpen}
                    className="w-full p-5 flex justify-between items-center text-xs uppercase tracking-wider font-semibold text-[var(--text)] text-left gap-4 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--gold)]"
                  >
                    <span className="flex items-center gap-2">
                      <HelpCircle size={14} className="text-[var(--gold)] flex-shrink-0" />
                      {item.question}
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
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

      </div>
    </main>
  );
}
