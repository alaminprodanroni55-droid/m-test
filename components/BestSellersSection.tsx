// components/BestSellersSection.tsx
// This client component renders a section displaying the store's best-selling products.
// It features category filter pills, dynamic ranking based on sales and reviews,
// and responsive product cards. The component hydrates from server props when available
// and falls back to context data. It includes haptic feedback for mobile interactions
// and skeleton loading states.

"use client";

import type { FC } from "react";
import { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { Trophy, ArrowRight, Flame, Sparkles } from "lucide-react";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import { ProductCard } from "@/components/ProductCard";
import { ProductCardSkeleton } from "@/components/SkeletonLoaders";
import type { Product, StoreSettings } from "@/types/ecommerce";
import { KineticTitle } from "@/components/KineticTitle";

interface BestSellersSectionProps {
  products?: Product[];
  storeSettings?: StoreSettings | null;
  title?: string;
  subtitle?: string;
}

export const BestSellersSection: FC<BestSellersSectionProps> = ({
  products: propProducts,
  storeSettings: propStoreSettings,
  title,
  subtitle,
}) => {
  const { products: contextProducts, storeSettings: contextStoreSettings, catalogReady } = useProducts();
  const { t } = useTranslation();

  // Prefer server-provided props for hydration, falling back to context data.
  const allProducts = propProducts || contextProducts;
  const storeSettings = propStoreSettings || contextStoreSettings;
  const brandName = storeSettings?.storeName || "Maison";

  const [activeCategory, setActiveCategory] = useState<string>("All");

  // Provides haptic feedback on supported mobile devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  // Extracts unique category names from the product list for the filter pills.
  const availableCategories = useMemo<string[]>(() => {
    if (!allProducts || allProducts.length === 0) return ["All"];

    const catSet = new Set<string>();
    allProducts.forEach((p) => {
      const rawCat = (p.category || "General").trim();
      const mainName = rawCat.split(/[\/➔]/)[0].trim();
      if (mainName) catSet.add(mainName);
    });

    return ["All", ...Array.from(catSet).slice(0, 5)];
  }, [allProducts]);

  // Ranks products by sales and reviews to determine the best sellers.
  const bestSellers = useMemo<Product[]>(() => {
    if (!allProducts || allProducts.length === 0) return [];

    let filtered = [...allProducts];
    if (activeCategory !== "All") {
      const target = activeCategory.toLowerCase().trim();
      filtered = filtered.filter((p) => {
        const mainName = (p.category || "").split(/[\/➔]/)[0].toLowerCase().trim();
        return mainName === target;
      });
    }

    return filtered
      .sort(
        (a, b) =>
          (b.soldLast24h || 0) - (a.soldLast24h || 0) ||
          b.reviewsCount - a.reviewsCount ||
          (b.rating || 5) - (a.rating || 5)
      )
      .slice(0, 4);
  }, [allProducts, activeCategory]);

  // Skeleton only while the catalog is actually loading; once the catalog is
  // ready but intentionally empty, the section renders nothing (array-trust).
  if (!allProducts || allProducts.length === 0) {
    if (!catalogReady) {
      return (
        <section className={`py-16 w-full max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16 font-sans select-none text-left`}>
          <div className="flex justify-between items-end mb-10 pb-6 border-b border-[var(--border)]/50">
            <div className="space-y-2">
              <div className="h-3 w-32 bg-[var(--border)]/60 rounded-full animate-pulse" />
              <div className="h-8 w-60 bg-[var(--border)]/60 rounded-xl animate-pulse" />
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {[...Array(4)].map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </section>
      );
    }
    return null;
  }

  if (bestSellers.length === 0) return null;

  const sectionSubtitle = subtitle || t("home.bestSellers.subtitle", "High Demand Selection");
  const sectionTitle =
    title || t("home.bestSellers.title", "{brand} Bestsellers").replace("{brand}", brandName);

  return (
    <section className={`py-16 md:py-20 w-full max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16 select-none font-sans text-left animate-fadein`}>
      {/* Section header with title and explore link */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 gap-4 border-b border-[var(--border)]/50 pb-6">
        <div>
          <span className="text-[10px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold block mb-2 flex items-center gap-1.5">
            <Trophy size={13} className="text-[var(--gold)]" />
            <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
            {sectionSubtitle}
          </span>
          <KineticTitle
            text={sectionTitle}
            as="h2"
            className="text-2xl sm:text-3xl md:text-4xl font-serif font-normal text-[var(--text)] tracking-wide"
          />
        </div>

        <Link
          href={activeCategory === "All" ? "/shop?sort=rating" : `/shop?category=${encodeURIComponent(activeCategory)}`}
          onClick={triggerHaptic}
          className="text-[10px] uppercase tracking-wider font-bold text-[var(--gold)] hover:text-[var(--text)] transition-colors flex items-center gap-1 shrink-0 group active:scale-95"
        >
          <span>
            {activeCategory === "All"
              ? t("home.bestSellers.exploreAll", "Explore All Bestsellers")
              : t("home.bestSellers.exploreCategory", "Explore {category} Drops").replace(
                  "{category}",
                  activeCategory
                )}
          </span>
          <ArrowRight size={11} className="group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      {/* Responsive category filter pills */}
      {availableCategories.length > 2 && (
        <div className="w-full flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar max-w-full mb-8 pb-2 px-2">
          {availableCategories.map((cat) => {
            const isSelected = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  triggerHaptic();
                  setActiveCategory(cat);
                }}
                aria-pressed={isSelected}
                className={`px-4 py-2 rounded-full text-[9.5px] uppercase font-bold tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-95 shadow-sm ${
                  isSelected
                    ? "bg-[var(--gold)] text-black font-black scale-105"
                    : "bg-[var(--card-bg)] text-[var(--text)]/70 hover:text-[var(--gold)] border border-[var(--border)]"
                }`}
              >
                {cat === "All" ? t("home.bestSellers.pillAll", "All Masterpieces") : cat}
              </button>
            );
          })}
        </div>
      )}

      {/* Best seller grid with dynamic ranking badges */}
      <div key={activeCategory} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 animate-fadein">
        {bestSellers.map((prod, idx) => (
          <div key={prod.id} className="relative group">
            <span className="absolute top-2.5 left-2.5 z-20 bg-black/80 backdrop-blur-md border border-[var(--gold)]/50 text-[var(--gold)] text-[7.5px] sm:text-[8px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded shadow-lg flex items-center gap-1 pointer-events-none">
              <Flame size={10} className="text-amber-500 fill-amber-500 animate-pulse" />
              {activeCategory === "All"
                ? t("home.bestSellers.rankAll", "#{rank} Best Seller").replace("{rank}", String(idx + 1))
                : t("home.bestSellers.rankCategory", "#{rank} in {category}")
                    .replace("{rank}", String(idx + 1))
                    .replace("{category}", activeCategory)}
            </span>

            <ProductCard product={prod} />
          </div>
        ))}
      </div>
    </section>
  );
};

export default BestSellersSection;
