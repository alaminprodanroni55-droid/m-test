// components/NewCollectionSection.tsx
// This client component renders a section showcasing new collection products
// with category filtering, progressive loading (infinite scroll with batch loading),
// and responsive grid layout. It supports dynamic titles and subtitles from store
// settings, and includes haptic feedback for mobile interactions.

"use client";

import type { FC } from "react";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";
import type { Product, StoreSettings } from "@/types/ecommerce";
import { ProductCard } from "@/components/ProductCard";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import { KineticTitle } from "@/components/KineticTitle";

interface NewCollectionSectionProps {
  products?: Product[];
  storeSettings?: StoreSettings | null;
  title?: string;
  subtitle?: string;
  initialCount?: number;
  batchSize?: number;
}

export const NewCollectionSection: FC<NewCollectionSectionProps> = ({
  products: propProducts,
  storeSettings: propStoreSettings,
  title,
  subtitle,
  initialCount = 8,
  batchSize = 4,
}) => {
  const { products: contextProducts, storeSettings: contextStoreSettings } = useProducts();
  const { t } = useTranslation();

  const allProducts = propProducts || contextProducts;
  const storeSettings = propStoreSettings || contextStoreSettings;

  // Dynamic title and subtitle from props, store settings, or the locale dictionaries.
  const displayTitle = title || storeSettings?.newCollectionTitle || t("home.newCollection.title", "New Collection");
  const displaySubtitle = subtitle || storeSettings?.newCollectionSubtitle || t("home.newCollection.subtitle", "Curated Selection");

  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [displayedCount, setDisplayedCount] = useState<number>(initialCount);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  const observerTargetRef = useRef<HTMLDivElement | null>(null);

  // Provides haptic feedback on supported mobile devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  // Automatically extracts unique category names from the product list.
  const availableCategories = useMemo<string[]>(() => {
    if (!allProducts || allProducts.length === 0) return ["All"];

    const catSet = new Set<string>();
    allProducts.forEach((p) => {
      const rawCat = (p.category || "General").trim();
      const mainName = rawCat.split(/[\/➔]/)[0].trim();
      if (mainName) catSet.add(mainName);
    });

    return ["All", ...Array.from(catSet)];
  }, [allProducts]);

  // Filters products based on the selected category (exact main-name match,
  // so "Home" never pulls in "Home Office" or "Home Decor" products).
  const filteredProducts = useMemo(() => {
    if (activeCategory === "All") return allProducts;
    const target = activeCategory.toLowerCase().trim();
    return allProducts.filter((p) => {
      const mainName = (p.category || "").split(/[\/➔]/)[0].toLowerCase().trim();
      return mainName === target;
    });
  }, [allProducts, activeCategory]);

  // Products currently displayed (limited by displayedCount).
  const displayedList = useMemo(() => {
    return filteredProducts.slice(0, displayedCount);
  }, [filteredProducts, displayedCount]);

  const hasMore = displayedCount < filteredProducts.length;

  // Reset displayed count when category changes.
  const handleCategoryChange = (cat: string) => {
    triggerHaptic();
    setActiveCategory(cat);
    setDisplayedCount(initialCount);
  };

  // Intersection Observer for progressive load-more.
  useEffect(() => {
    if (!observerTargetRef.current || filteredProducts.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isLoadingMore && hasMore) {
          setIsLoadingMore(true);
          setTimeout(() => {
            setDisplayedCount((prev) => Math.min(prev + batchSize, filteredProducts.length));
            setIsLoadingMore(false);
          }, 350);
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(observerTargetRef.current);
    return () => observer.disconnect();
  }, [filteredProducts.length, hasMore, isLoadingMore, batchSize]);

  if (allProducts.length === 0) return null;

  return (
    <section className={`py-16 md:py-20 w-full flex flex-col items-center max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16 select-none font-sans text-left animate-fadein`}>
      {/* Section header */}
      <div className="text-center mb-10">
        <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold flex items-center justify-center gap-1.5">
          <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
          {displaySubtitle}
        </span>
        <KineticTitle
          text={displayTitle}
          as="h2"
          className="text-3xl md:text-4xl font-serif text-[var(--text)] tracking-wide"
        />
        <div className="w-12 h-0.5 bg-[var(--gold)] mt-4 mx-auto" />
      </div>

      {/* Responsive category filter pills with no scroll clipping */}
      {availableCategories.length > 2 && (
        <div className="w-full flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar max-w-full mb-10 pb-2 px-2">
          {availableCategories.map((cat) => {
            const isSelected = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                aria-pressed={isSelected}
                className={`px-4 py-2 rounded-full text-[9.5px] uppercase font-bold tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-95 shadow-sm ${
                  isSelected
                    ? "bg-[var(--gold)] text-black font-black scale-105"
                    : "bg-[var(--card-bg)] text-[var(--text)]/70 hover:text-[var(--gold)] border border-[var(--border)]"
                }`}
              >
                {cat === "All" ? t("home.newCollection.pillAll", "All Pieces") : cat}
              </button>
            );
          })}
        </div>
      )}

      {/* Product grid */}
      <div
        key={activeCategory}
        className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 w-full mb-8 animate-fadein"
      >
        {displayedList.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {/* Load more spinner and end-of-catalog actions */}
      <div ref={observerTargetRef} className="w-full flex flex-col items-center justify-center py-6 gap-3">
        {isLoadingMore && (
          <div className="flex items-center gap-2.5 bg-[var(--card-bg)] border border-[var(--gold)]/30 px-5 py-2.5 rounded-2xl shadow-md animate-fadein">
            <div className="w-4 h-4 border-2 border-[var(--gold)] border-t-transparent rounded-full animate-spin shrink-0" />
            <span className="text-[9px] uppercase font-mono font-bold text-[var(--gold)] tracking-widest">
              {t("home.newCollection.loadingMore", "Curating next batch...")}
            </span>
          </div>
        )}

        {!hasMore && filteredProducts.length > 0 && (
          <div className="text-center space-y-3 pt-2 animate-fadein">
            <span className="text-[8.5px] uppercase font-mono text-[var(--muted)] tracking-widest block">
              {t("home.newCollection.showingAll", "Showing all {count} curated {category}")
                .replace("{count}", String(filteredProducts.length))
                .replace(
                  "{category}",
                  activeCategory === "All"
                    ? t("home.newCollection.allItems", "items")
                    : activeCategory
                )}
            </span>
            <Link
              href={activeCategory === "All" ? "/shop" : `/shop?category=${encodeURIComponent(activeCategory)}`}
              onClick={triggerHaptic}
              className="inline-flex items-center gap-2 px-8 py-3.5 border border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black font-sans text-xs uppercase tracking-[0.2em] font-semibold transition-all duration-300 rounded-xl cursor-pointer active:scale-95 shadow-md group"
            >
              <span>{t("home.newCollection.exploreAll", "Explore Entire Boutique Collection")}</span>
              <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
};

export default NewCollectionSection;
