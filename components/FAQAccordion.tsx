// components/FAQAccordion.tsx
// This client component renders an accessible, searchable FAQ accordion section.
// It fetches FAQ data from the API, caches it in localStorage for fast subsequent loads,
// and supports live search filtering. The component also injects JSON-LD schema markup
// for SEO (Google's FAQPage rich results). The accordion is fully keyboard accessible
// and follows WCAG 2.1 AAA standards for expandable content.

"use client";

/** Accessible Frequently Asked Questions Accordion */

import type { FC } from "react";
import { useState, useEffect, useMemo, useCallback } from "react";
import { ChevronDown, MessageCircle, HelpCircle, Search, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import { localizeText } from "@/lib/i18n-content";
import { KineticTitle } from "@/components/KineticTitle";

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

interface FAQAccordionProps {
  title?: string;
  subtitle?: string;
  initialFaqs?: FAQItem[];
}

export const FAQAccordion: FC<FAQAccordionProps> = ({
  title,
  subtitle,
  initialFaqs,
}) => {
  const { storeSettings } = useProducts();
  const { t, language } = useTranslation();
  const brandName = storeSettings?.storeName || "Maison";

  // Dynamic title and subtitle with fallbacks.
  const displayTitle = title || t("home.faq.title", "Quick Answers & Support");
  const displaySubtitle = subtitle || t("home.faq.subtitle", "Frequently Asked Questions");

  // State for FAQ items with zero-CLS SSR and localStorage cache.
  const [items, setItems] = useState<FAQItem[]>(() => {
    if (initialFaqs && initialFaqs.length > 0) return initialFaqs;
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("maison_cached_faqs");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        } catch (e) {
          console.warn("[FAQAccordion] Error parsing cached FAQs from storage:", e);
        }
      }
    }
    return [];
  });

  const [isLoading, setIsLoading] = useState<boolean>(() => {
    if (initialFaqs && initialFaqs.length > 0) return false;
    if (typeof window !== "undefined" && localStorage.getItem("maison_cached_faqs")) return false;
    return true;
  });

  const [openId, setOpenId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Provides haptic feedback on supported mobile devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  // Sync with server-provided initial data and cache it.
  useEffect(() => {
    if (initialFaqs && initialFaqs.length > 0) {
      setItems(initialFaqs);
      if (typeof window !== "undefined") {
        localStorage.setItem("maison_cached_faqs", JSON.stringify(initialFaqs));
      }
      setIsLoading(false);
    }
  }, [initialFaqs]);

  // Background fetch to keep FAQ data fresh.
  useEffect(() => {
    const fetchFaqs = async () => {
      try {
        const res = await fetch("/api/faq");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setItems(data);
            if (typeof window !== "undefined") {
              localStorage.setItem("maison_cached_faqs", JSON.stringify(data));
            }
          }
        }
      } catch (err) {
        console.error("FAQ fetch error:", err);
      } finally {
        setIsLoading(false);
      }
    };

    void fetchFaqs();
  }, []);

  // Toggles the expanded state of a single FAQ item.
  const toggleItem = (id: string) => {
    triggerHaptic();
    setOpenId((prev) => (prev === id ? null : id));
  };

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

  // Filters FAQ items based on the search query (including translations).
  const filteredItems = useMemo(() => {
    const localized = items.map(localizeFaq);
    if (!searchQuery.trim()) return localized;
    const q = searchQuery.toLowerCase().trim();
    return localized.filter(
      (item) => item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)
    );
  }, [items, searchQuery, localizeFaq]);

  // Builds JSON-LD schema for Google's FAQPage rich results.
  const faqSchemaJsonLd = useMemo(() => {
    if (items.length === 0) return null;
    return {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: items.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    };
  }, [items]);

  if (isLoading && items.length === 0) {
    return (
      <div className="py-16 text-center text-xs uppercase tracking-widest text-[var(--gold)] animate-pulse font-sans">
        {t("home.faq.loading", "Retrieving Atelier FAQ Directory...")}
      </div>
    );
  }

  if (items.length === 0) return null;

  return (
    <section
      role="region"
      aria-label={t("home.faq.ariaSection", "Frequently Asked Questions Section")}
      className="py-16 md:py-20 px-4 md:px-8 max-w-4xl mx-auto w-full font-sans text-left select-none animate-fadein"
    >
      {/* Google SEO rich snippet injection */}
      {faqSchemaJsonLd && (
        <script
          type="application/ld+json"

          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchemaJsonLd) }}
        />
      )}

      {/* Section header */}
      <div className="text-center mb-10">
        <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold flex items-center justify-center gap-1.5">
          <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
          {displaySubtitle}
        </span>
        <KineticTitle
            text={displayTitle}
            as="h2"
            className="text-2xl sm:text-3xl md:text-4xl font-normal font-serif text-[var(--text)] tracking-wide"
            />
        <div className="w-12 h-0.5 bg-[var(--gold)] mt-4 mx-auto" />
      </div>

      {/* Live search input, displayed when there are more than 4 items */}
      {items.length > 4 && (
        <div className="relative max-w-md mx-auto mb-8">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t(
              "home.faq.searchPlaceholder",
              "Search questions or keywords (e.g. shipping, returns)..."
            )}
            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl px-4 py-2.5 pl-10 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] shadow-sm font-light"
          />
          <Search size={14} className="absolute left-3.5 top-3.5 text-[var(--muted)]" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3.5 top-3 text-[var(--muted)] hover:text-[var(--text)] text-xs font-bold"
            >
              <X size={14} />
            </button>
          )}
        </div>
      )}

      {/* WCAG 2.1 AAA accessible accordion list */}
      <div className="flex flex-col gap-3.5">
        {filteredItems.length > 0 ? (
          filteredItems.map((item) => {
            const isOpen = openId === item.id;
            const buttonId = `faq-btn-${item.id}`;
            const panelId = `faq-panel-${item.id}`;

            return (
              <div
                key={item.id}
                className={`border rounded-2xl overflow-hidden transition-all duration-300 ${
                  isOpen
                    ? "border-[var(--gold)]/60 bg-[var(--card-bg)] shadow-md"
                    : "border-[var(--border)] bg-[var(--card-bg)]/40 hover:border-[var(--gold)]/30"
                }`}
              >
                <button
                  type="button"
                  id={buttonId}
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[var(--gold)] shrink-0">
                      <HelpCircle size={16} />
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-[var(--text)] group-hover:text-[var(--gold)] transition-colors leading-snug">
                      {item.question}
                    </span>
                  </div>
                  <ChevronDown
                    size={16}
                    className={`text-[var(--gold)] shrink-0 transition-transform duration-300 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {/* Expandable answer panel with WAI-ARIA region */}
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className={`overflow-hidden transition-all duration-300 ease-in-out ${
                    isOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
                  }`}
                >
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-[var(--muted)] font-light leading-relaxed border-t border-[var(--border)]/40 font-sans">
                    {item.answer}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-8 text-xs text-[var(--muted)] border border-dashed border-[var(--border)] rounded-2xl">
            {t("home.faq.noResults", 'No matching questions found for \u201c{query}\u201d.').replace(
              "{query}",
              searchQuery
            )}
          </div>
        )}
      </div>

      {/* Callout link to the concierge desk */}
      <div className="mt-10 pt-6 border-t border-[var(--border)]/40 text-center select-none">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <div className="flex items-center gap-2 text-xs text-[var(--muted)] font-light">
            <MessageCircle size={14} className="text-[var(--gold)]" />
            <span>
              {t("home.faq.conciergePrompt", "Still have questions about our {brand} collections?").replace(
                "{brand}",
                brandName
              )}
            </span>
          </div>
          <Link
            href="/contact"
            onClick={triggerHaptic}
            className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold text-[var(--gold)] hover:text-[var(--text)] transition-colors border-b border-[var(--gold)]/40 hover:border-[var(--gold)] pb-0.5 active:scale-95"
          >
            {t("home.faq.conciergeLink", "Chat with our concierge desk ➔")}
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FAQAccordion;
