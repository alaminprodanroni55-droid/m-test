// components/InstagramUGCGallery.tsx
// This client component renders a shoppable Instagram gallery that displays
// user-generated content (UGC) posts with product tagging. Each UGC post
// shows an image, username, and likes count, with a hover overlay for quick
// product addition. Clicking a post opens a modal with product details,
// size selection, and add-to-cart functionality. The gallery renders only
// admin-configured posts (server props or the live API) and hides entirely
// when none are configured.

"use client";

/** Shoppable Instagram Social Feed */

import type { FC } from "react";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { canUseNextImage } from "@/lib/remote-image";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import { ShoppingBag, X, ExternalLink, Instagram, Heart, Sparkles, Check } from "lucide-react";
import type { Product, Variant } from "@/types/ecommerce";
import { useTranslation } from "@/context/LanguageContext";
import { localizeText } from "@/lib/i18n-content";
import { KineticTitle } from "@/components/KineticTitle";
import { useModalKeyboard } from "@/components/header/useModalKeyboard";

export interface UGCItem {
  id: string;
  image: string;
  productId: number;
  username: string;
  likes: number;
  instagramUrl?: string;
}

interface InstagramUGCGalleryProps {
  title?: string;
  subtitle?: string;
  initialUgcPosts?: UGCItem[];
}

// Legacy rows may hold non-http(s) URLs; links are only rendered for safe
// http(s) targets so a javascript: or junk URL can never be injected.
const safeInstagramUrl = (url?: string | null): string | undefined =>
  url && /^https?:\/\//i.test(url) ? url : undefined;

// Catalog-resolved pricing for the tagged product: SKU (matched by variant
// color) > variant > base product price. Catalog data is the single source
// of price — no invented premiums, and unparsable values never reach the UI.
const resolveCatalogPrice = (
  product: Product,
  variant?: Variant
): { price: number; oldPrice: number | null } => {
  const toNumber = (v: unknown): number | null => {
    if (v === undefined || v === null || v === "") return null;
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  };

  const variantColor = (variant?.color || "default").trim().toLowerCase();
  const matchedSku =
    product.skus && Array.isArray(product.skus)
      ? product.skus.find((s) => {
          const skuColor = (s.color || "default").trim().toLowerCase();
          return skuColor === "default" || skuColor === variantColor;
        })
      : null;

  return {
    price: toNumber(matchedSku?.price) ?? toNumber(variant?.price) ?? product.price,
    oldPrice: toNumber(matchedSku?.oldPrice) ?? toNumber(variant?.oldPrice) ?? toNumber(product.oldPrice),
  };
};

export const InstagramUGCGallery: FC<InstagramUGCGalleryProps> = ({
  title,
  subtitle,
  initialUgcPosts,
}) => {
  const { products, storeSettings } = useProducts();
  const { addToCart } = useCart();
  const { showToast } = useFeedback();
  const { t, language } = useTranslation();

  const productTitle = (p: Product) => localizeText(p, language, "title", p.title);

  // Dynamic brand name for white-label customization.
  const brandName = storeSettings?.storeName || "Maison";
  const displayTitle = title || t("home.ugc.title", "As Seen on Instagram");
  const displaySubtitle =
    subtitle ||
    t("home.ugc.subtitle", "Tag @{brand} to be featured").replace(
      "{brand}",
      brandName.toLowerCase().replace(/\s+/g, "")
    );
  const currency = storeSettings?.currencySymbol || "$";

  const [isClient, setIsClient] = useState(false);

  // Initializes UGC items from server-provided props only — no fabricated
  // defaults; the live API fetch fills in configured posts after mount.
  const [items, setItems] = useState<UGCItem[]>(() =>
    initialUgcPosts && initialUgcPosts.length > 0 ? initialUgcPosts : []
  );

  const [isLoading, setIsLoading] = useState<boolean>(
    () => !initialUgcPosts || initialUgcPosts.length === 0
  );

  const [activeItem, setActiveItem] = useState<UGCItem | null>(null);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [selectedSizes, setSelectedSizes] = useState<Record<number, string>>({});
  // Track selected variant index per product
  const [selectedVariants, setSelectedVariants] = useState<Record<number, number>>({});
  const [addedMap, setAddedMap] = useState<Record<string, boolean>>({});

  const modalRef = useRef<HTMLDivElement | null>(null);

  // Provides haptic feedback on supported mobile devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Shared modal keyboard behavior: Escape closes and Tab stays trapped.
  useModalKeyboard(!!activeItem, () => setActiveItem(null), modalRef);

  // Sync with server-provided initial data.
  useEffect(() => {
    if (initialUgcPosts && initialUgcPosts.length > 0) {
      setItems(initialUgcPosts);
      setIsLoading(false);
    }
  }, [initialUgcPosts]);

  // Background fetch to keep UGC data fresh.
  useEffect(() => {
    const fetchUgcPosts = async () => {
      try {
        const res = await fetch("/api/ugc");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setItems(data);
          }
        }
      } catch {
        // Server-rendered initial posts stay visible on transient failures.
      } finally {
        setIsLoading(false);
      }
    };

    void fetchUgcPosts();
  }, []);

  const getProduct = useCallback(
    (productId: number): Product | undefined => {
      return products.find((p) => p.id === productId);
    },
    [products]
  );

  const handleSizeChange = (productId: number, size: string) => {
    setSelectedSizes((prev) => ({ ...prev, [productId]: size }));
  };

  // Handles quick add-to-cart from the hover overlay or modal.
  const handleQuickAdd = (item: UGCItem, e: React.MouseEvent) => {
    e.stopPropagation();
    triggerHaptic();

    const product = getProduct(item.productId);
    if (product) {
      const variant = product.variants?.[0] || { color: "Default", image: product.image };
      const size = selectedSizes[product.id] || product.sizes?.[0] || "Standard";
      const { price } = resolveCatalogPrice(product, product.variants?.[0]);

      addToCart(product, variant, size, true, price);
      setAddedMap((prev) => ({ ...prev, [item.id]: true }));
      showToast(
        t("home.trending.addedToast", 'Added "{title}" to your shopping bag!').replace(
          "{title}",
          productTitle(product)
        ),
        "success"
      );
      setTimeout(() => {
        setAddedMap((prev) => ({ ...prev, [item.id]: false }));
      }, 2000);
    }
  };

  if (isLoading && items.length === 0) {
    return (
      <div className="py-16 text-center text-xs uppercase tracking-widest text-[var(--gold)] animate-pulse font-sans">
        {t("home.ugc.loading", "Retrieving Instagram Gallery...")}
      </div>
    );
  }

  if (items.length === 0) return null;

  return (
    <section className="w-full bg-[var(--card-bg)]/40 border-y border-[var(--border)]/40 font-sans select-none text-left animate-fadein">
      <div className={`max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16 py-16 md:py-20`}>
      {/* Section header */}
      <div className="text-center mb-10">
        <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold flex items-center justify-center gap-1.5">
          <Instagram size={13} className="text-[var(--gold)]" />
          <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
          {displaySubtitle}
        </span>
        <KineticTitle
            text={displayTitle}
            as="h2"
            className="text-2xl md:text-3xl font-normal font-serif text-[var(--text)] tracking-wide"
            />
        <div className="luxe-hairline w-12 mt-4 mx-auto" />
      </div>

      {/* 6-column symmetric Instagram grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 md:gap-3">
        {items.map((item) => {
          const product = getProduct(item.productId);
          const isHovered = hoveredItem === item.id;
          const isAdded = addedMap[item.id] || false;

          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              aria-haspopup="dialog"
              aria-label={`${item.username} · ${t("home.ugc.quickAdd", "Quick Add")}`}
              className="relative aspect-square overflow-hidden group cursor-pointer bg-[var(--bg)] border border-[var(--border)]/60 rounded-2xl shadow-sm hover:border-[var(--gold)]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/50 transition-all duration-300"
              onMouseEnter={() => setHoveredItem(item.id)}
              onMouseLeave={() => setHoveredItem(null)}
              onClick={() => {
                triggerHaptic();
                setActiveItem(item);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  triggerHaptic();
                  setActiveItem(item);
                }
              }}
            >
              {canUseNextImage(item.image) ? (
                <Image
                  src={item.image}
                  alt={t("home.ugc.styleAlt", "{username}'s style").replace("{username}", item.username)}
                  fill
                  sizes="(max-width: 768px) 50vw, 16.67vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-700"
                />
              ) : (
                <img
                  src={item.image}
                  alt={t("home.ugc.styleAlt", "{username}'s style").replace("{username}", item.username)}
                  className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform duration-700"
                  loading="lazy"
                  decoding="async"
                />
              )}

              {/* Desktop hover quick-add overlay */}
              {isHovered && product && (
                <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center gap-2 animate-fadein p-3 text-center z-10">
                  <span className="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold truncate max-w-full">
                    {productTitle(product)}
                  </span>
                  <span className="text-xs font-bold text-white font-serif">
                    {currency}{resolveCatalogPrice(product, product.variants?.[0]).price.toLocaleString()}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => handleQuickAdd(item, e)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-[8px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-95 shadow-md ${
                      isAdded
                        ? "bg-green-600 text-white font-black"
                        : "bg-[var(--gold)] hover:bg-white text-black"
                    }`}
                  >
                    {isAdded ? <Check size={11} /> : <ShoppingBag size={11} />}
                    <span>{isAdded ? t("home.ugc.added", "Added") : t("home.ugc.quickAdd", "Quick Add")}</span>
                  </button>

                  {safeInstagramUrl(item.instagramUrl) && (
                    <a
                      href={safeInstagramUrl(item.instagramUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-[7.5px] uppercase font-bold text-[var(--gold)] hover:underline flex items-center gap-1 mt-0.5"
                    >
                      {t("home.ugc.viewOnInstagram", "View on Instagram")} <ExternalLink size={9} />
                    </a>
                  )}
                </div>
              )}

              {/* Bottom username badge */}
              <div className="absolute bottom-2 left-2 bg-black/75 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-white/15 flex items-center gap-1 z-10 pointer-events-none">
                <Instagram size={10} className="text-[var(--gold)]" />
                <span className="text-[7.5px] text-white/90 font-medium font-mono">{item.username}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal rendered via React Portal with mobile viewport protection */}
      {isClient &&
        activeItem &&
        createPortal(
          <div
            className="fixed inset-0 bg-black/85 backdrop-blur-md z-[99999] flex items-center justify-center p-3 sm:p-6 animate-fadein font-sans select-none overflow-y-auto"
            onClick={() => setActiveItem(null)}
          >
            <div
              ref={modalRef}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent="true"
              role="dialog"
              aria-modal="true"
              className="bg-[var(--card-bg)] border border-[var(--gold)]/40 rounded-3xl max-w-2xl w-full max-h-[92dvh] overflow-y-auto no-scrollbar shadow-2xl relative text-left my-auto"
            >
              {/* Close button positioned within safe boundary */}
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                className="absolute top-3 right-3 sm:top-4 sm:right-4 z-30 text-[var(--muted)] hover:text-white bg-black/75 backdrop-blur-md p-2 rounded-full border border-white/20 cursor-pointer transition-colors shadow-lg active:scale-95"
                aria-label={t("home.ugc.ariaClose", "Close Modal")}
              >
                <X size={16} />
              </button>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-5 sm:gap-6 p-5 sm:p-6 md:p-8">
                {/* Left column: Instagram photo with likes */}
                <div className="md:col-span-3 relative aspect-[4/3] sm:aspect-square w-full rounded-2xl overflow-hidden bg-[var(--bg)] border border-[var(--border)] shadow-md">
                  {canUseNextImage(activeItem.image) ? (
                    <Image
                      src={activeItem.image}
                      alt={t("home.ugc.styleAlt", "{username}'s style").replace("{username}", activeItem.username)}
                      fill
                      sizes="(max-width: 768px) 100vw, 400px"
                      className="object-cover"
                    />
                  ) : (
                    <img
                      src={activeItem.image}
                      alt={t("home.ugc.styleAlt", "{username}'s style").replace("{username}", activeItem.username)}
                      className="absolute inset-0 h-full w-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                  <div className="absolute bottom-3 left-3 bg-black/80 backdrop-blur-md px-3 py-1 rounded-full text-[8.5px] text-white/90 font-medium font-mono border border-white/15 flex items-center gap-1.5 shadow-md">
                    <Heart size={11} className="text-red-500 fill-red-500" />
                    <span>
                      {t("home.ugc.likesCount", "{username} · {likes} likes")
                        .replace("{username}", activeItem.username)
                        .replace("{likes}", String(activeItem.likes))}
                    </span>
                  </div>
                </div>

                {/* Right column: product details, variant & size selector, and buy button */}
                <div className="md:col-span-2 flex flex-col justify-between text-left">
                  {(() => {
                    const product = getProduct(activeItem.productId);
                    if (!product)
                      return (
                        <div className="text-center my-auto py-10 text-xs text-[var(--muted)]">
                          {t("home.ugc.productUnavailable", "Product not available in current catalog.")}
                        </div>
                      );

                    // Resolve active variant, size, and dynamic pricing
                    const currentVarIdx = selectedVariants[product.id] || 0;
                    const activeVariant =
                      product.variants?.[currentVarIdx] ||
                      product.variants?.[0] || { color: "Default", image: product.image };
                    const activeSize = selectedSizes[product.id] || product.sizes?.[0] || "Standard";
                    const { price: activePrice, oldPrice: activeOldPrice } = resolveCatalogPrice(product, activeVariant);

                    return (
                      <>
                        <div className="space-y-3">
                          <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block">
                            {t("home.ugc.shoppableLook", "{category} · Shoppable Look").replace("{category}", product.category)}
                          </span>
                          <h3 className="font-serif text-base sm:text-lg font-semibold text-[var(--text)] leading-snug">
                            {productTitle(product)}
                          </h3>

                          <div className="flex items-baseline gap-2">
                            <span className="text-xl font-bold text-[var(--text)] font-serif">
                              {currency}{activePrice.toLocaleString()}
                            </span>
                          </div>

                          <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed line-clamp-3">
                            {localizeText(product, language, "details", product.details || t("home.ugc.fallbackDetails", "Featured patron look.")).slice(0, 110) +
                              (localizeText(product, language, "details", product.details || "").length > 110 ? "..." : "")}
                          </p>

                          {/* Color / Variant Selection Swatches */}
                          {product.variants && product.variants.length > 1 && (
                            <div className="pt-2 border-t border-[var(--border)]/40 space-y-1.5">
                              <span className="block text-[8px] uppercase font-bold text-[var(--gold)] tracking-wider">
                                {t("home.ugc.colorLabel", "Color:")} <b className="text-[var(--text)]">{activeVariant.color}</b>
                              </span>
                              <div className="flex gap-2 flex-wrap">
                                {product.variants.map((v, vIdx) => (
                                  <button
                                    key={vIdx}
                                    type="button"
                                    onClick={() => {
                                      triggerHaptic();
                                      setSelectedVariants((prev) => ({ ...prev, [product.id]: vIdx }));
                                    }}
                                    className={`relative w-8 h-9 rounded-lg overflow-hidden border-2 transition-all cursor-pointer p-0.5 ${
                                      vIdx === currentVarIdx
                                        ? "border-[var(--gold)] scale-105 shadow-sm ring-1 ring-[var(--gold)]/30"
                                        : "border-[var(--border)] opacity-60 hover:opacity-100"
                                    }`}
                                    title={v.color}
                                  >
                                    {canUseNextImage(v.image || product.image) ? (
                                      <Image
                                        src={v.image || product.image}
                                        alt={v.color}
                                        fill
                                        sizes="32px"
                                        className="object-cover rounded-md"
                                      />
                                    ) : (
                                      <img
                                        src={v.image || product.image}
                                        alt={v.color}
                                        className="absolute inset-0 h-full w-full object-cover rounded-md"
                                        loading="lazy"
                                        decoding="async"
                                      />
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Size selector dropdown */}
                          {product.sizes && product.sizes.length > 0 && (
                            <div className="pt-2 border-t border-[var(--border)]/40 space-y-1.5">
                              <label className="block text-[8px] uppercase font-bold text-[var(--gold)] tracking-wider">
                                {t("home.ugc.selectSizeLabel", "Select Size:")}
                              </label>
                              <select
                                value={activeSize}
                                onChange={(e) => handleSizeChange(product.id, e.target.value)}
                                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-semibold focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                              >
                                {product.sizes.map((sz) => (
                                  <option key={sz} value={sz}>
                                    {t("home.ugc.sizeOption", "Size: {size}").replace("{size}", sz)}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>

                        {/* Action buttons */}
                        <div className="flex flex-col gap-2.5 mt-5 pt-4 border-t border-[var(--border)]">
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic();
                              addToCart(product, activeVariant, activeSize, true, activePrice, activeOldPrice);
                              showToast(
                                t("home.dealOfDay.addedToast", 'Added "{title}" ({color}) to bag!')
                                  .replace("{title}", productTitle(product))
                                  .replace("{color}", activeVariant.color),
                                "success"
                              );
                              setActiveItem(null);
                            }}
                            className="w-full py-3.5 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] text-[9px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer active:scale-95 shadow-md border border-transparent hover:border-[var(--gold)] flex items-center justify-center gap-2"
                          >
                            <ShoppingBag size={13} />{" "}
                            {t("home.ugc.addWithPrice", "Add to Bag • {amount}").replace(
                              "{amount}",
                              `${currency}${activePrice.toLocaleString()}`
                            )}
                          </button>

                          {safeInstagramUrl(activeItem.instagramUrl) && (
                            <a
                              href={safeInstagramUrl(activeItem.instagramUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={triggerHaptic}
                              className="w-full py-2.5 border border-[var(--border)] hover:border-[var(--gold)] text-[8.5px] font-bold uppercase tracking-wider text-center rounded-xl transition-all flex items-center justify-center gap-1.5 hover:bg-[var(--bg)]"
                            >
                              <Instagram size={11} />{" "}
                              {t("home.ugc.viewOriginalPost", "View Original Post")}{" "}
                              <ExternalLink size={10} />
                            </a>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>
    </section>
  );
};

export default InstagramUGCGallery;
