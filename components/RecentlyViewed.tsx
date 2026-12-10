// components/RecentlyViewed.tsx
// Displays a horizontally scrollable carousel of products that the user
// has recently viewed. Uses localStorage to persist the browsing history
// across sessions and excludes the currently viewed product from the list.

"use client";

import React, { useState, useEffect } from "react";
import { Clock, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/types/ecommerce";

export function RecentlyViewed({ currentProductId }: { currentProductId?: number }) {
  const { products } = useProducts();
  const { t } = useTranslation();
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const scrollRef = React.useRef<HTMLDivElement | null>(null);

  // Loads the recently viewed product IDs from localStorage on mount.
  // Filters out the current product (if provided) and matches with available product data.
  useEffect(() => {
    if (typeof window === "undefined" || !products || products.length === 0) return;

    const savedIds: number[] = JSON.parse(localStorage.getItem("maison_recently_viewed") || "[]");

    const matched = savedIds
      .filter(id => id !== currentProductId)
      .map(id => products.find(p => p.id === id))
      .filter((p): p is Product => p !== undefined);

    setRecentProducts(matched.slice(0, 8));
  }, [products, currentProductId]);

  // Saves the current product ID to localStorage history whenever it changes.
  // Ensures no duplicates and keeps only the last 10 entries.
  useEffect(() => {
    if (!currentProductId || typeof window === "undefined") return;

    const savedIds: number[] = JSON.parse(localStorage.getItem("maison_recently_viewed") || "[]");
    const updatedIds = Array.from(new Set([currentProductId, ...savedIds])).slice(0, 10);
    localStorage.setItem("maison_recently_viewed", JSON.stringify(updatedIds));
  }, [currentProductId]);

  // Clears the entire browsing history from localStorage and resets local state.
  const handleClearHistory = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("maison_recently_viewed");
      setRecentProducts([]);
    }
  };

  // Scrolls the carousel left or right by a portion of the container width.
  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    const { scrollLeft, clientWidth } = scrollRef.current;
    scrollRef.current.scrollTo({
      left: direction === "left" ? scrollLeft - clientWidth * 0.75 : scrollLeft + clientWidth * 0.75,
      behavior: "smooth",
    });
  };

  // Hides the entire component if there are no recently viewed products.
  if (recentProducts.length === 0) return null;

  return (
    <div className="border-t border-[var(--border)] mt-16 pt-12 font-sans select-none text-left animate-fadein">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-6 gap-4">
        <div>
          <span className="text-[9px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold block mb-1 flex items-center gap-1.5">
            <Clock size={12} /> {t("pdpMod.rv.tag", "Browser History")}
          </span>
          <h3 className="font-serif text-xl sm:text-2xl font-normal text-[var(--text)]">{t("pdpMod.rv.title", "Recently Viewed Masterpieces")}</h3>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          <button
            type="button"
            onClick={handleClearHistory}
            className="text-[9px] uppercase tracking-wider font-bold text-red-500 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Trash2 size={11} /> {t("pdpMod.rv.clear", "Clear History")}
          </button>

          {recentProducts.length > 2 && (
            <div className="flex gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => scroll("left")}
                className="w-8 h-8 border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)] rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-95 bg-[var(--card-bg)] shadow-sm"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => scroll("right")}
                className="w-8 h-8 border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)] rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-95 bg-[var(--card-bg)] shadow-sm"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      <div ref={scrollRef} className="flex overflow-x-auto scroll-smooth gap-4 md:gap-6 pb-4 no-scrollbar snap-x snap-mandatory">
        {recentProducts.map(p => (
          <div key={p.id} className="min-w-[220px] sm:min-w-[260px] md:min-w-[280px] snap-start shrink-0">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </div>
  );
}
