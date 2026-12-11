// components/MegaMenu.tsx
// This client component renders a full-screen, three-pane mega menu for the
// store's shop navigation. The left pane displays the top 10 product categories
// (sorted by product count), the middle pane shows a vertical stacked list of
// products belonging to the selected category, and the right pane displays a
// large showcase image and details for the currently hovered product. The menu
// opens on hover/click and includes keyboard accessibility and haptic feedback.

"use client";

/**
 * 10/10 Master Interactive 3-Pane Luxury Mega Menu
 * Features:
 * 1. Left Pane: Top 10 Curated Categories (Hover to switch)
 * 2. Middle Pane: Vertical Stacked Products List (One below another)
 * 3. Right Pane: Large Dynamic Masterpiece Showcase of the currently hovered product.
 */

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronDown, ArrowRight, Grid, X, Sparkles, Star, Eye } from "lucide-react";
import { useProducts } from "@/context/ProductsContext";
import type { Product } from "@/types/ecommerce";
import { useTranslation } from "@/context/LanguageContext";

interface MegaMenuProps {
  triggerLabel?: string;
  triggerIcon?: React.ReactNode;
}

export function MegaMenu({
  triggerLabel = "Shop",
  triggerIcon = <Grid size={13} />,
}: MegaMenuProps) {
  const { products, storeSettings } = useProducts();
  const currency = storeSettings?.currencySymbol || "$";
  const _brandName = storeSettings?.storeName || "Maison";
  const { t } = useTranslation();

  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>("");
  const [hoveredProductId, setHoveredProductId] = useState<number | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try { navigator.vibrate(15); } catch {}
    }
  }, []);

  // Extracts the top 10 categories from all products, sorted by product count.
  const top10Categories = useMemo(() => {
    if (!products || products.length === 0) return [];

    const categoryMap = new Map<string, { count: number; coverImage: string }>();

    products.forEach((p) => {
      const rawCat = (p.category || "General").trim();
      const mainName = rawCat.split(/[\/➔]/)[0].trim();
      if (!mainName) return;

      if (!categoryMap.has(mainName)) {
        categoryMap.set(mainName, { count: 0, coverImage: p.image });
      }
      const item = categoryMap.get(mainName)!;
      item.count += 1;
    });

    return Array.from(categoryMap.entries())
      .map(([name, data]) => ({
        name,
        count: data.count,
        coverImage: data.coverImage,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [products]);

  // Auto-select the first category on initial load.
  useEffect(() => {
    if (top10Categories.length > 0 && !activeCategory) {
      setActiveCategory(top10Categories[0].name);
    }
  }, [top10Categories, activeCategory]);

  const currentActiveCategory = activeCategory || top10Categories[0]?.name || "";

  // Fetches the top 10 products for the currently selected category,
  // sorted by sales and reviews.
  const top10ProductsOfCategory = useMemo<Product[]>(() => {
    if (!currentActiveCategory || !products) return [];
    const target = currentActiveCategory.trim().toLowerCase();

    return products
      .filter((p) => {
        const rawCat = (p.category || "").trim().toLowerCase();
        const mainName = rawCat.split(/[\/➔]/)[0].trim().toLowerCase();
        return mainName === target;
      })
      .sort((a, b) => (b.soldLast24h || 0) - (a.soldLast24h || 0) || b.reviewsCount - a.reviewsCount)
      .slice(0, 10);
  }, [products, currentActiveCategory]);

  // Selects the product to display in the showcase pane.
  // Prefers the hovered product, otherwise falls back to the first product.
  const activeShowcaseProduct = useMemo<Product | null>(() => {
    if (top10ProductsOfCategory.length === 0) return null;
    if (hoveredProductId) {
      const found = top10ProductsOfCategory.find((p) => p.id === hoveredProductId);
      if (found) return found;
    }
    return top10ProductsOfCategory[0];
  }, [top10ProductsOfCategory, hoveredProductId]);

  // Real product count of the active category (the middle pane lists only a
  // top-10 slice, so its length must never be shown as the category total).
  const activeCategoryCount = useMemo(() => {
    const match = top10Categories.find((cat) => cat.name === currentActiveCategory);
    return match ? match.count : top10ProductsOfCategory.length;
  }, [top10Categories, currentActiveCategory, top10ProductsOfCategory.length]);

  // Free-shipping threshold from the admin-configured cart progress tiers,
  // mirroring the cart ProgressBar and Atelier AI Curator.
  const conciergeThreshold = useMemo(() => {
    const config = storeSettings?.cartProgressBarConfig;
    if (config) {
      try {
        const parsed = typeof config === "string" ? JSON.parse(config) : config;
        const tier1 = Number(parsed?.tier1);
        if (Number.isFinite(tier1) && tier1 > 0) return tier1;
      } catch (_e) {
        // Malformed config falls through to the default threshold.
      }
    }
    return 150;
  }, [storeSettings?.cartProgressBarConfig]);

  // Reset the hovered product to the first product when the category changes.
  useEffect(() => {
    if (top10ProductsOfCategory.length > 0) {
      setHoveredProductId(top10ProductsOfCategory[0].id);
    } else {
      setHoveredProductId(null);
    }
  }, [currentActiveCategory, top10ProductsOfCategory]);

  const handleMouseEnter = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    closeTimeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 180);
  };

  // Handles click outside, Escape key, and cleanup.
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  return (
    <div 
      className="relative inline-block select-none overflow-visible" 
      ref={menuRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          triggerHaptic();
          setIsOpen(!isOpen);
        }}
        className="flex items-center gap-1.5 font-sans text-[11px] tracking-[0.2em] uppercase font-semibold hover:text-[var(--gold)] transition-colors py-2 group cursor-pointer focus:outline-none"
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        {triggerIcon}
        <span>{triggerLabel}</span>
        <ChevronDown
          size={12}
          className={`transition-all duration-300 ${isOpen ? "rotate-180 text-[var(--gold)]" : ""}`}
        />
      </button>

      {/* Fullscreen backdrop with blur effect */}
      <div
        className={`fixed inset-0 z-50 flex items-start justify-center pt-16 md:pt-24 transition-all duration-300 ease-out ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setIsOpen(false)}
        style={{
          backdropFilter: isOpen ? "blur(8px)" : "none",
          backgroundColor: isOpen ? "rgba(0,0,0,0.65)" : "transparent",
        }}
      >
        <div
          role="dialog"
          aria-label={t("megaMenu.dialogAria", "Shop categories and showcase")}
          className={`w-full max-w-6xl mx-2 sm:mx-4 bg-[var(--card-bg)] text-[var(--text)] border border-[var(--border)] rounded-2xl md:rounded-3xl shadow-2xl overflow-hidden max-h-[85vh] md:max-h-[82vh] flex flex-col justify-between transform transition-all duration-300 ${
            isOpen ? "translate-y-0 scale-100" : "translate-y-4 scale-95"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="absolute top-3 right-3 md:top-4 md:right-4 z-30 text-[var(--muted)] hover:text-[var(--gold)] p-1.5 rounded-full bg-[var(--bg)]/80 border border-[var(--border)] transition-all cursor-pointer shadow-sm active:scale-95"
            aria-label={t("megaMenu.closeAria", "Close Mega Menu")}
          >
            <X size={16} />
          </button>

          <div className="flex-1 overflow-y-auto no-scrollbar">
            {/* 3-column premium grid layout */}
            <div className="grid grid-cols-1 md:grid-cols-12 min-h-[420px] md:min-h-[470px]">
              
              {/* Left column: Top 10 categories list */}
              <div className="md:col-span-3 bg-[var(--bg)]/60 border-r border-[var(--border)] p-4 md:p-5 text-left flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[8.5px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block flex items-center gap-1">
                      <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
                      {t("megaMenu.categories", "Categories")}
                    </span>
                    <span className="text-[8px] font-mono text-[var(--muted)]">
                      {t("megaMenu.hoverToSwitch", "Hover to switch")}
                    </span>
                  </div>

                  <nav className="flex flex-col gap-1 max-h-[50vh] overflow-y-auto no-scrollbar pr-1">
                    {top10Categories.map((cat, idx) => {
                      const isSelected = currentActiveCategory === cat.name;

                      return (
                        <button
                          key={cat.name}
                          type="button"
                          onMouseEnter={() => {
                            setActiveCategory(cat.name);
                          }}
                          onClick={() => {
                            triggerHaptic();
                            setActiveCategory(cat.name);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs font-serif transition-all duration-200 cursor-pointer flex items-center justify-between ${
                            isSelected
                              ? "bg-[var(--gold)] text-black font-bold shadow-md scale-[1.01]"
                              : "text-[var(--text)]/85 hover:bg-[var(--gold)]/10 hover:text-[var(--gold)]"
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="font-mono text-[9px] opacity-60">0{idx + 1}</span>
                            <span className="truncate">{cat.name}</span>
                          </div>
                          <span className={`text-[8px] font-mono px-1.5 py-0.2 rounded-full ${
                            isSelected ? "bg-black/20 text-black font-bold" : "bg-[var(--bg)] text-[var(--muted)]"
                          }`}>
                            {cat.count}
                          </span>
                        </button>
                      );
                    })}
                  </nav>
                </div>

                <Link
                  href="/shop"
                  onClick={() => setIsOpen(false)}
                  className="text-[9px] uppercase tracking-wider font-bold text-[var(--gold)] hover:underline block pt-3 border-t border-[var(--border)]/40 text-center mt-3"
                >
                  {t("megaMenu.viewAllCategories", "View All Categories ➔")}
                </Link>
              </div>

              {/* Middle column: Stacked product list (one below another) */}
              <div className="md:col-span-5 border-r border-[var(--border)] p-4 md:p-5 text-left flex flex-col justify-between bg-[var(--bg)]/20">
                <div>
                  <div className="flex justify-between items-center mb-3 pb-2 border-b border-[var(--border)]/40">
                    <span className="text-[10px] uppercase tracking-widest text-[var(--gold)] font-bold truncate">
                      {t("megaMenu.categoryItems", "{category} Items ({count})").replace("{category}", currentActiveCategory).replace("{count}", String(activeCategoryCount))}
                    </span>
                    <span className="text-[8px] text-[var(--muted)] font-mono">
                      {t("megaMenu.hoverToPreview", "Hover to preview image")}
                    </span>
                  </div>

                  {/* Vertical stacked product cards */}
                  <div className="flex flex-col gap-2 max-h-[50vh] overflow-y-auto no-scrollbar pr-1">
                    {top10ProductsOfCategory.length > 0 ? (
                      top10ProductsOfCategory.map((p) => {
                        const isHovered = (activeShowcaseProduct?.id === p.id);

                        return (
                          <div
                            key={p.id}
                            onMouseEnter={() => setHoveredProductId(p.id)}
                            className={`p-2.5 rounded-2xl border transition-all duration-200 cursor-pointer flex items-center justify-between gap-3 ${
                              isHovered
                                ? "bg-[var(--gold)]/15 border-[var(--gold)] shadow-md scale-[1.01]"
                                : "bg-[var(--card-bg)] border-[var(--border)]/60 hover:border-[var(--gold)]/40"
                            }`}
                          >
                            <Link
                              href={`/product/${p.id}`}
                              className="flex items-center gap-3 min-w-0 flex-1"
                              onClick={() => setIsOpen(false)}
                            >
                              <div className="relative w-11 h-12 rounded-xl overflow-hidden border border-[var(--border)] shrink-0 bg-black shadow-inner">
                                <Image
                                  src={p.image}
                                  alt={p.title}
                                  fill
                                  sizes="44px"
                                  className="object-cover"
                                />
                              </div>
                              <div className="min-w-0 text-left space-y-0.5 flex-1">
                                <h5 className={`font-serif text-xs font-semibold truncate transition-colors ${
                                  isHovered ? "text-[var(--gold)]" : "text-[var(--text)]"
                                }`}>
                                  {p.title}
                                </h5>
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-serif font-bold text-[var(--text)] font-mono">
                                    {currency}{p.price.toLocaleString()}
                                  </span>
                                  {p.oldPrice && p.oldPrice > p.price && (
                                    <span className="text-[8.5px] text-[var(--muted)] line-through font-mono">
                                      {currency}{p.oldPrice.toLocaleString()}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </Link>

                            <Link
                              href={`/product/${p.id}`}
                              onClick={() => setIsOpen(false)}
                              className={`p-1.5 rounded-lg border transition-all shrink-0 ${
                                isHovered 
                                  ? "bg-[var(--gold)] text-black border-[var(--gold)]" 
                                  : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)]"
                              }`}
                              title={t("megaMenu.inspectTitle", "Inspect Product")}
                            >
                              <ArrowRight size={12} />
                            </Link>
                          </div>
                        );
                      })
                    ) : (
                      <div className="text-center py-16 text-xs text-[var(--muted)] font-light">
                        {t("megaMenu.noProducts", "No products listed under {category}.").replace("{category}", currentActiveCategory)}
                      </div>
                    )}
                  </div>
                </div>

                <Link
                  href={`/shop?category=${encodeURIComponent(currentActiveCategory)}`}
                  onClick={() => setIsOpen(false)}
                  className="text-[9px] uppercase tracking-wider font-bold text-[var(--gold)] hover:underline block pt-3 border-t border-[var(--border)]/40 text-center mt-2"
                >
                  {t("megaMenu.viewAllCategoryProducts", "View All {category} Products ({count}) ➔").replace("{category}", currentActiveCategory).replace("{count}", String(activeCategoryCount))}
                </Link>
              </div>

              {/* Right column: Live high-definition product showcase */}
              <div className="md:col-span-4 p-4 md:p-5 flex flex-col justify-between text-left bg-[var(--bg)]/40">
                {activeShowcaseProduct ? (
                  <div className="space-y-3 h-full flex flex-col justify-between animate-fadein">
                    
                    {/* Large product image with overlay details */}
                    <Link
                      href={`/product/${activeShowcaseProduct.id}`}
                      onClick={() => setIsOpen(false)}
                      className="relative aspect-[4/5] w-full rounded-2xl md:rounded-3xl overflow-hidden border border-[var(--border)] hover:border-[var(--gold)] block group/showcase bg-black shadow-lg"
                    >
                      <Image
                        key={activeShowcaseProduct.id}
                        src={activeShowcaseProduct.image}
                        alt={activeShowcaseProduct.title}
                        fill
                        priority
                        sizes="(max-width: 768px) 100vw, 320px"
                        className="object-cover group-hover/showcase:scale-105 transition-transform duration-700"
                      />

                      {/* Gradient overlay and badges */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent flex flex-col justify-between p-4 pointer-events-none">
                        <div className="flex justify-between items-start">
                          <span className="text-[8px] uppercase tracking-widest font-extrabold text-[var(--gold)] bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 shadow-sm">
                            {t("megaMenu.featuredMasterpiece", "★ Featured Masterpiece")}
                          </span>

                          {activeShowcaseProduct.oldPrice && activeShowcaseProduct.oldPrice > activeShowcaseProduct.price && (
                            <span className="bg-red-600 text-white text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow-md">
                              −{Math.round(((activeShowcaseProduct.oldPrice - activeShowcaseProduct.price) / activeShowcaseProduct.oldPrice) * 100)}%
                            </span>
                          )}
                        </div>

                        <div className="text-white space-y-1 text-left">
                          <span className="text-[8px] tracking-[0.2em] text-[var(--gold)] uppercase font-bold block">
                            {activeShowcaseProduct.category}
                          </span>
                          <h4 className="font-serif text-sm sm:text-base font-bold text-white line-clamp-1">
                            {activeShowcaseProduct.title}
                          </h4>
                          <div className="flex items-center gap-2 pt-0.5">
                            <span className="font-serif text-sm font-bold text-[var(--gold)]">
                              {currency}{activeShowcaseProduct.price.toLocaleString()}
                            </span>
                            {activeShowcaseProduct.rating && (
                              <div className="flex items-center gap-0.5 text-[var(--gold)] text-[9px]">
                                <Star size={10} fill="currentColor" />
                                <span className="font-mono font-bold text-white">
                                  {activeShowcaseProduct.rating.toFixed(1)}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </Link>

                    {/* View product details button */}
                    <Link
                      href={`/product/${activeShowcaseProduct.id}`}
                      onClick={() => setIsOpen(false)}
                      className="w-full py-2.5 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-sans text-[9px] font-bold tracking-widest uppercase rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)] text-center"
                    >
                      <Eye size={12} /> {t("megaMenu.viewDetails", "View Masterpiece Details ➔")}
                    </Link>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-xs text-[var(--muted)]">
                    {t("megaMenu.hoverToInspect", "Hover over a product to inspect")}
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* Bottom bar with shipping info and concierge link */}
          <div className="border-t border-[var(--border)] px-4 py-2.5 md:px-6 md:py-3 flex items-center justify-between bg-[var(--bg)]/40 text-[8.5px] md:text-[9.5px] uppercase tracking-wider text-[var(--muted)] font-mono shrink-0">
            <span className="flex items-center gap-1.5 truncate">
              <Sparkles size={11} className="text-[var(--gold)] shrink-0" />
              <span>{t("megaMenu.conciergeDelivery", "Complimentary insured express concierge delivery over {amount}").replace("{amount}", `${currency}${conciergeThreshold.toLocaleString()}`)}</span>
            </span>

            <Link
              href="/contact"
              className="font-bold text-[var(--gold)] hover:underline shrink-0 ml-2"
              onClick={() => setIsOpen(false)}
            >
              {t("megaMenu.conciergeDesk", "Concierge Desk ➔")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MegaMenu;
