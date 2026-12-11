// components/TrendingNowSection.tsx
// Displays a curated editorial-style section featuring trending products.
// Shows up to three products explicitly marked as trending and renders
// nothing when none are flagged — no fabricated backfill. Includes
// quick-add and wishlist actions, with a visual magazine-style layout.

"use client";

import React, { useState, useMemo, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { Flame, Star, Heart, ShoppingBag, Eye, ArrowRight, Sparkles, Check } from "lucide-react";
import type {StoreSettings,  Product, Variant } from "@/types/ecommerce";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";
import { localizeText } from "@/lib/i18n-content";
import { KineticTitle } from "@/components/KineticTitle";

interface TrendingNowConfigData {
  trendingTitle?: string;
  trendingBadge?: string;
}

interface TrendingNowSectionProps {
  products?: Product[];
  storeSettings?: StoreSettings | null;
  flashSaleConfig?: TrendingNowConfigData | null;
  title?: string;
  subtitle?: string;
}

// Catalog-resolved pricing: SKU > variant > base product price.
// Catalog data is the single source of price — no invented premiums.
const resolveCatalogPrice = (prod: Product): { price: number; oldPrice: number | null } => {
  const variant = prod.variants?.[0];
  const variantColor = (variant?.color || "default").trim().toLowerCase();
  const matchedSku =
    prod.skus && Array.isArray(prod.skus)
      ? prod.skus.find((s) => {
          const skuColor = (s.color || "default").trim().toLowerCase();
          return skuColor === "default" || skuColor === variantColor;
        })
      : null;
  const price =
    matchedSku && typeof matchedSku.price === "number"
      ? Number(matchedSku.price)
      : variant?.price !== undefined && variant?.price !== null && variant?.price !== ""
      ? Number(variant.price)
      : prod.price;
  const rawOldPrice =
    matchedSku && typeof matchedSku.oldPrice === "number"
      ? matchedSku.oldPrice
      : variant?.oldPrice !== undefined && variant?.oldPrice !== null
      ? Number(variant.oldPrice)
      : prod.oldPrice;
  return { price, oldPrice: rawOldPrice != null ? Number(rawOldPrice) : null };
};

export function TrendingNowSection({
  products = [],
  storeSettings,
  flashSaleConfig,
  title,
  subtitle,
}: TrendingNowSectionProps) {
  const { addToCart, toggleWishlist, isInWishlist, openQuickView } = useCart();
  const { storeSettings: contextStoreSettings } = useProducts();
  const { showToast } = useFeedback();
  const { t, language } = useTranslation();

  const activeSettings = storeSettings || contextStoreSettings;
  const currency = activeSettings?.currencySymbol || "$";

  const [addedMap, setAddedMap] = useState<Record<number, boolean>>({});

  // Triggers a subtle haptic feedback on compatible devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  // Only explicitly tagged trending products are shown, capped at three —
  // untagged products are never promoted into a fabricated trend claim.
  const displayTrending = useMemo<Product[]>(() => {
    return products.filter((p) => p.isTrending === true).slice(0, 3);
  }, [products]);

  // Handles one-click addition to cart with the default variant and size.
  const handleQuickAdd = (prod: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    triggerHaptic();

    const activeVariant: Variant = prod.variants?.[0] || { color: "Default", image: prod.image };
    const defaultSize = prod.sizes && prod.sizes.length > 0 ? prod.sizes[0] : "Standard";
    const { price, oldPrice } = resolveCatalogPrice(prod);

    addToCart(prod, activeVariant, defaultSize, true, price, oldPrice);
    setAddedMap((prev) => ({ ...prev, [prod.id]: true }));
    showToast(
      t("home.trending.addedToast", 'Added "{title}" to your shopping bag!').replace(
        "{title}",
        localizeText(prod, language, "title", prod.title)
      ),
      "success"
    );
    setTimeout(() => {
      setAddedMap((prev) => ({ ...prev, [prod.id]: false }));
    }, 2000);
  };

  // Triggers the quick view modal for a product.
  const handleQuickViewTrigger = (prod: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    triggerHaptic();
    openQuickView(prod);
  };

  if (displayTrending.length === 0) return null;

  // Admin config seeds English defaults; treat empty or default-English
  // values as unset so the locale dictionaries apply, while genuine custom
  // text still takes precedence.
  const configTitle = flashSaleConfig?.trendingTitle?.trim();
  const configBadge = flashSaleConfig?.trendingBadge?.trim();
  const sectionBadge =
    subtitle ||
    (configBadge && configBadge.toLowerCase() !== "store favorites"
      ? configBadge
      : t("home.trending.badge", "Store Favorites"));
  const sectionTitle =
    title ||
    (configTitle && configTitle.toLowerCase() !== "trending now"
      ? configTitle
      : t("home.trending.title", "Trending Now"));

  return (
    <section className={`py-16 md:py-20 w-full max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16 select-none font-sans text-left animate-fadein`}>
      {/* Section header with decorative badge and title. */}
      <div className="text-center mb-12">
        <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold flex items-center justify-center gap-1.5">
          <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
          {sectionBadge}
        </span>
        <KineticTitle
            text={sectionTitle}
            as="h2"
            className="text-2xl sm:text-3xl md:text-4xl font-normal font-serif text-[var(--text)] tracking-wide"
            />
        <div className="w-12 h-0.5 bg-[var(--gold)] mt-4 mx-auto" />
      </div>

      {/* Three-column editorial-style grid layout. */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        {displayTrending.map((prod, idx) => {
          const { price: displayPrice, oldPrice: displayOldPrice } = resolveCatalogPrice(prod);
          const hasDiscount = displayOldPrice !== null && displayOldPrice > displayPrice;
          const discountPct = hasDiscount
            ? Math.round(((displayOldPrice! - displayPrice) / displayOldPrice!) * 100)
            : null;

          const isWishlisted = isInWishlist(prod.id);
          const isAdded = addedMap[prod.id] || false;

          return (
            <article
              key={prod.id}
              className="relative group bg-[var(--card-bg)] border border-[var(--border)] rounded-[2rem] p-5 md:p-6 hover:border-[var(--gold)]/60 transition-all duration-500 flex flex-col justify-between shadow-sm hover:shadow-xl"
            >
              {/* Large watermark-style index number (01, 02, 03) for editorial feel. */}
              <span className="absolute top-4 right-6 font-serif text-5xl sm:text-6xl font-black text-[var(--gold)]/10 group-hover:text-[var(--gold)]/25 transition-colors pointer-events-none select-none">
                0{idx + 1}
              </span>

              <div className="flex flex-col gap-4">
                {/* Product image container with overlay actions on hover. */}
                <div className="relative aspect-square rounded-2xl overflow-hidden bg-[var(--bg)] border border-[var(--border)]/60">
                  {discountPct && (
                    <span className="absolute top-2.5 left-2.5 z-20 bg-[var(--gold)] text-black font-sans text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow-md">
                      {t("home.trending.percentOff", "−{count}% OFF").replace("{count}", String(discountPct))}
                    </span>
                  )}

                  {/* Wishlist toggle button. */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      triggerHaptic();
                      toggleWishlist(prod);
                    }}
                    aria-label={t("home.trending.ariaWishlist", "Toggle wishlist")}
                    className={`absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full border backdrop-blur-md flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
                      isWishlisted
                        ? "bg-[var(--gold)] border-[var(--gold)] text-black"
                        : "bg-black/50 border-white/20 text-white hover:border-[var(--gold)] hover:text-[var(--gold)]"
                    }`}
                  >
                    <Heart size={13} fill={isWishlisted ? "currentColor" : "none"} />
                  </button>

                  <Link href={`/product/${prod.id}`} className="block w-full h-full">
                    <Image
                      src={prod.image}
                      alt={localizeText(prod, language, "title", prod.title)}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                  </Link>

                  {/* Quick view button that appears on hover. */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center pointer-events-none">
                    <button
                      type="button"
                      onClick={(e) => handleQuickViewTrigger(prod, e)}
                      className="pointer-events-auto inline-flex items-center gap-1.5 font-sans text-[8.5px] tracking-widest uppercase text-white bg-black/70 hover:bg-[var(--gold)] hover:text-black border border-white/20 px-3.5 py-1.5 rounded-full backdrop-blur-md transition-all active:scale-95 shadow-lg cursor-pointer"
                    >
                      <Eye size={12} /> {t("home.trending.quickView", "Quick View")}
                    </button>
                  </div>
                </div>

                {/* Product details: category, title, rating, and badge. */}
                <div className="text-left space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-sans text-[8.5px] tracking-widest text-[var(--gold)] uppercase font-bold">
                      {prod.category}
                    </span>

                    {(prod.reviewsCount || 0) > 0 && (
                      <div className="flex items-center gap-1 text-[var(--gold)]">
                        <Star size={10} fill="currentColor" />
                        <span className="font-mono text-[9px] font-bold text-[var(--text)]">
                          {prod.rating?.toFixed(1)}
                        </span>
                      </div>
                    )}
                  </div>

                  <Link href={`/product/${prod.id}`} className="block">
                    <h3 className="font-serif text-sm sm:text-base font-semibold text-[var(--text)] group-hover:text-[var(--gold)] transition-colors leading-snug line-clamp-1">
                      {localizeText(prod, language, "title", prod.title)}
                    </h3>
                  </Link>

                  <span className="text-[8px] sm:text-[8.5px] text-red-500 font-bold uppercase tracking-wider flex items-center gap-1 pt-0.5 animate-pulse">
                    <Flame size={11} className="fill-current" /> {t("home.trending.selectedMasterpiece", "Selected Masterpiece")}
                  </span>
                </div>
              </div>

              {/* Pricing and action buttons row. */}
              <div className="border-t border-[var(--border)]/50 pt-4 mt-6 flex justify-between items-center gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="font-serif text-base sm:text-lg font-bold text-[var(--text)]">
                    {currency}{displayPrice.toLocaleString()}
                  </span>
                  {hasDiscount && (
                    <span className="text-[10px] text-[var(--muted)] line-through font-light font-mono">
                      {currency}{displayOldPrice!.toLocaleString()}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {/* Quick add to cart button. */}
                  <button
                    type="button"
                    onClick={(e) => handleQuickAdd(prod, e)}
                    className={`px-2.5 py-2 rounded-xl text-[8.5px] font-bold uppercase tracking-wider border transition-all cursor-pointer flex items-center gap-1 active:scale-95 shadow-sm ${
                      isAdded
                        ? "bg-green-600 text-white border-green-600 font-black"
                        : "bg-[var(--bg)] border-[var(--gold)]/40 text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black"
                    }`}
                    title={t("home.trending.ariaQuickAdd", "Quick add to bag")}
                  >
                    {isAdded ? <Check size={11} /> : <ShoppingBag size={11} />}
                    <span>{isAdded ? t("home.trending.added", "Added") : t("home.trending.addToBag", "+ Bag")}</span>
                  </button>

                  {/* Link to full product page. */}
                  <Link
                    href={`/product/${prod.id}`}
                    onClick={triggerHaptic}
                    className="py-2 px-3 bg-[var(--gold)] group-hover:bg-black text-black group-hover:text-[var(--gold)] font-sans text-[8.5px] font-bold tracking-widest uppercase transition-all rounded-xl shadow-sm border border-transparent hover:border-[var(--gold)] flex items-center gap-1"
                  >
                    {t("home.trending.view", "View")} <ArrowRight size={10} />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default TrendingNowSection;
