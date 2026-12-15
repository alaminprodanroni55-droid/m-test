// components/header/SearchModal.tsx
// Fullscreen search modal (Theme-Aware with Integrated Voice Search):
// typo-tolerant fuzzy search, recent searches, popular categories,
// keyboard navigation, and live matching results.

"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { X, Sparkles, Mic, MicOff, Clock, Trash2, ArrowRight, TrendingUp } from "lucide-react";
import Link from "next/link";
import { searchProductsFuzzy } from "@/lib/fuzzySearch";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import { useModalKeyboard } from "./useModalKeyboard";
import { useVoiceSearch } from "./useVoiceSearch";

export default function SearchModal() {
  const router = useRouter();
  const { searchOpen, setSearchOpen } = useCart();
  const { t } = useTranslation();
  const { products, storeSettings, catalogReady } = useProducts();
  const modalRef = useRef<HTMLDivElement>(null);

  const currency = storeSettings?.currencySymbol || "$";

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [selectedResultIndex, setSelectedResultIndex] = useState<number>(-1);

  const voice = useVoiceSearch({
    onSpeechResult: (speech) => {
      setSearchQuery(speech);
      saveSearchKeyword(speech);
    },
  });
  const { isListening, hasSpeechSupport, stopListening, handleToggleVoiceSearch } = voice;

  const closeSearch = useCallback(() => {
    stopListening();
    setSearchOpen(false);
    setSearchQuery("");
    setSelectedResultIndex(-1);
  }, [stopListening, setSearchOpen]);

  useModalKeyboard(searchOpen, closeSearch, modalRef);

  // Load recent searches from localStorage.
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("maison_recent_searches");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setRecentSearches(parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0));
        }
      } catch (_error) {}
    }
  }, [searchOpen]);

  const saveSearchKeyword = (keyword: string) => {
    const clean = keyword.trim();
    if (!clean) return;
    const updated = Array.from(new Set([clean, ...recentSearches])).slice(0, 5);
    setRecentSearches(updated);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("maison_recent_searches", JSON.stringify(updated));
      } catch (_error) {}
    }
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("maison_recent_searches");
      } catch (_error) {}
    }
  };

  const executeSearch = (keyword: string) => {
    const clean = keyword.trim();
    if (!clean) return;
    saveSearchKeyword(clean);
    setSearchOpen(false);
    router.push(`/shop?search=${encodeURIComponent(clean)}`);
    setSearchQuery("");
    setSelectedResultIndex(-1);
  };

  // Fuzzy search results for the search modal.
  const liveSearchResults = useMemo(() => {
    if (!searchQuery.trim() || !products || products.length === 0) return [];

    const fuzzyResults = searchProductsFuzzy(products, searchQuery, 5);
    if (fuzzyResults.length > 0) return fuzzyResults;

    const q = searchQuery.toLowerCase().trim();
    return products.filter((p) => {
      const title = (p.title || "").toLowerCase();
      const category = (p.category || "").toLowerCase();
      const sku = (p.sku || "").toLowerCase();
      const details = (p.details || "").toLowerCase();
      return title.includes(q) || category.includes(q) || sku.includes(q) || details.includes(q);
    }).slice(0, 5);
  }, [searchQuery, products]);

  const dynamicPopularCategories = useMemo<string[]>(() => {
    if (!products || products.length === 0) {
      return [];
    }

    const catCounts: Record<string, number> = {};
    products.forEach((p) => {
      const rawCat = (p.category || "General").trim();
      const mainName = rawCat.split(/[\/➔]/)[0].trim();
      if (mainName) {
        catCounts[mainName] = (catCounts[mainName] || 0) + 1;
      }
    });

    const sorted = Object.entries(catCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name)
      .slice(0, 6);

    return sorted;
  }, [products]);

  // Popular categories are filtered links, not keyword searches: they open the
  // shop page pre-filtered on the category instead of a full-text ?search=.
  const browseCategory = (catName: string) => {
    setSearchOpen(false);
    router.push(`/shop?category=${encodeURIComponent(catName)}`);
    setSearchQuery("");
    setSelectedResultIndex(-1);
  };

  if (!searchOpen) return null;

  return (
    <div
          ref={modalRef}
          className="fixed inset-0 z-[100] bg-[var(--bg)]/98 dark:bg-black/95 backdrop-blur-xl flex flex-col items-center justify-start pt-16 md:pt-24 px-4 md:px-6 transition-all duration-300 animate-fadein font-sans select-none text-[var(--text)]"
          role="dialog"
          aria-modal="true"
        >
          {/* Close modal button */}
          <button
            type="button"
            onClick={closeSearch}
            className="absolute top-6 right-6 md:top-8 md:right-10 text-[var(--muted)] hover:text-[var(--gold)] border border-[var(--border)] hover:border-[var(--gold)] bg-[var(--card-bg)] w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-all shadow-md active:scale-95"
            aria-label={t("header.close_search", "Close search modal")}
          >
            <X size={18} />
          </button>

          <div className="w-full max-w-2xl text-center space-y-6">
            <div className="space-y-1">
              <span className="font-sans text-[9px] tracking-[0.4em] text-[var(--gold)] uppercase block font-bold flex items-center justify-center gap-1.5">
                <Sparkles size={12} className="text-[var(--gold)] animate-pulse" />
                {t("header.search_banner", "Live Typo-Tolerant & Voice Search")}
              </span>
              <p className="text-[10px] text-[var(--muted)] uppercase tracking-widest">
                {t("header.search_help", "Speak into mic or type • Use ↑ ↓ arrows to navigate • Esc to exit")}
              </p>
            </div>

            {/* Big Search Input with Microphone Integration */}
            <div className="relative flex items-center">
              <input
                type="text"
                placeholder={isListening ? t("header.listening_placeholder", "Listening... Speak clearly now") : t("common.search", "Search by title, category or SKU...")}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedResultIndex(-1);
                }}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    if (liveSearchResults.length > 0) {
                      setSelectedResultIndex((prev) => (prev < liveSearchResults.length - 1 ? prev + 1 : 0));
                    }
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    if (liveSearchResults.length > 0) {
                      setSelectedResultIndex((prev) => (prev > 0 ? prev - 1 : liveSearchResults.length - 1));
                    }
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    if (selectedResultIndex >= 0 && liveSearchResults[selectedResultIndex]) {
                      const selectedProduct = liveSearchResults[selectedResultIndex];
                      saveSearchKeyword(selectedProduct.title);
                      setSearchOpen(false);
                      router.push(`/product/${selectedProduct.id}`);
                      setSearchQuery("");
                      setSelectedResultIndex(-1);
                    } else if (searchQuery.trim()) {
                      executeSearch(searchQuery);
                    }
                  }
                  // Escape is owned by useModalKeyboard's document capture
                  // listener, which also stops an active voice session.
                }}
                className="w-full bg-transparent border-b-2 border-[var(--border)] focus:border-[var(--gold)] pb-3 text-xl md:text-3xl text-center text-[var(--text)] placeholder-[var(--muted)]/50 focus:outline-none transition-colors font-serif tracking-wide pr-14 pl-14"
              />

              {/* 10/10 Voice Search Trigger Button */}
              {hasSpeechSupport && (
                <button
                  type="button"
                  onClick={handleToggleVoiceSearch}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 p-2.5 rounded-full transition-all cursor-pointer ${
                    isListening
                      ? "bg-red-500 text-white animate-pulse shadow-lg scale-110 ring-4 ring-red-500/30"
                      : "text-[var(--gold)] hover:bg-[var(--gold)]/10 hover:scale-105"
                  }`}
                  title={isListening ? t("header.stop_listening", "Stop Listening") : t("header.search_by_voice", "Search by Voice")}
                  aria-label={t("header.voice_search", "Voice Search")}
                >
                  {isListening ? <MicOff size={20} /> : <Mic size={20} />}
                </button>
              )}
            </div>

            {/* Visual listening indicator */}
            {isListening && (
              <div className="flex items-center justify-center gap-1.5 animate-fadein text-[9px] uppercase tracking-widest text-red-500 font-bold -mt-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                <span>{t("header.mic_active", "Microphone Active • Speak clearly into your microphone")}</span>
              </div>
            )}

            {/* Default State: Recent Searches & Categories */}
            {!searchQuery.trim() && (
              <div className="space-y-6 animate-fadein text-left pt-2">
                {recentSearches.length > 0 && (
                  <div className="p-4 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl space-y-2.5 shadow-sm">
                    <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-2">
                      <span className="text-[8.5px] uppercase tracking-widest text-[var(--gold)] font-bold flex items-center gap-1.5">
                        <Clock size={11} /> {t("header.recent_searches", "Recent Searches")}
                      </span>
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="text-[8px] uppercase tracking-wider font-bold text-red-500 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={10} /> {t("header.clear_history", "Clear History")}
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {recentSearches.map((term, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => executeSearch(term)}
                          className="px-3.5 py-2 rounded-xl border border-[var(--border)] hover:border-[var(--gold)] bg-[var(--bg)] text-[10px] uppercase font-bold text-[var(--text)] hover:text-[var(--gold)] transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                        >
                          <span>{term}</span>
                          <ArrowRight size={10} className="text-[var(--gold)]" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Popular Categories Card */}
                {dynamicPopularCategories.length > 0 && (
                <div className="p-4 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl space-y-2.5 shadow-sm">
                  <span className="text-[8.5px] uppercase tracking-widest text-[var(--gold)] font-bold block border-b border-[var(--border)]/40 pb-2 flex items-center gap-1.5">
                    <TrendingUp size={11} /> {t("header.popular_categories", "Popular Store Categories")}
                  </span>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {dynamicPopularCategories.map((catName) => (
                      <button
                        key={catName}
                        type="button"
                        onClick={() => browseCategory(catName)}
                        className="px-3.5 py-1.5 rounded-xl border border-[var(--gold)]/30 hover:border-[var(--gold)] bg-[var(--gold)]/10 hover:bg-[var(--gold)] hover:text-black text-[10px] uppercase font-bold text-[var(--gold)] transition-all cursor-pointer shadow-xs active:scale-95"
                      >
                        {catName}
                      </button>
                    ))}
                  </div>
                </div>
                )}
              </div>
            )}

            {/* Live Search Matching Results */}
            {searchQuery.trim() && (
              <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-4 text-left shadow-2xl max-h-[55vh] overflow-y-auto no-scrollbar animate-fadein space-y-3">
                <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-2">
                  <span className="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold">
                    {t("header.matching_results", "Matching Results ({count})").replace("{count}", String(liveSearchResults.length))}
                  </span>
                </div>

                {liveSearchResults.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {liveSearchResults.map((prod, idx) => {
                      const isHighlighted = idx === selectedResultIndex;

                      return (
                        <Link
                          key={prod.id}
                          href={`/product/${prod.id}`}
                          onClick={() => {
                            saveSearchKeyword(prod.title);
                            setSearchOpen(false);
                            setSearchQuery("");
                            setSelectedResultIndex(-1);
                          }}
                          className={`flex items-center justify-between p-2.5 rounded-xl border transition-all duration-200 group ${
                            isHighlighted
                              ? "bg-[var(--gold)]/15 border-[var(--gold)] shadow-md scale-[1.01]"
                              : "border-[var(--border)]/40 hover:bg-[var(--bg)] hover:border-[var(--gold)]/40"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative w-10 h-12 rounded-lg overflow-hidden border border-[var(--border)] bg-[var(--card-bg)] shrink-0">
                              <Image src={prod.image} alt={prod.title} fill sizes="40px" className="object-cover" />
                            </div>
                            <div className="min-w-0 space-y-0.5">
                              <span className="text-[7.5px] uppercase tracking-wider text-[var(--gold)] font-bold block truncate">
                                {prod.category}
                              </span>
                              <h5 className="font-serif text-xs font-semibold text-[var(--text)] group-hover:text-[var(--gold)] transition-colors truncate">
                                {prod.title}
                              </h5>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-serif text-xs font-bold text-[var(--text)]">
                              {currency}{prod.price.toLocaleString()}
                            </span>
                            <ArrowRight size={12} className={`text-[var(--gold)] transition-opacity ${isHighlighted ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`} />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : !catalogReady ? (
                  <div className="text-center py-8 text-xs text-[var(--muted)] space-y-1.5">
                    <p>{t("header.catalog_loading", "Checking the catalog…")}</p>
                  </div>
                ) : (
                  <div className="text-center py-8 text-xs text-[var(--muted)] space-y-1.5">
                    <p>{t("header.no_match", 'No exact match for "{query}".').replace("{query}", searchQuery)}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
  );
}
