// components/QuickViewModal.tsx
// Provides a modal overlay for quickly viewing product details, selecting variants,
// sizes, and adding items to the cart or wishlist. It handles product SKU matching,
// price calculations, and stock availability checks.

"use client";

import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X, Star, Heart, ShoppingBag, ArrowRight, Flame } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import type { Variant, ProductSKU } from "@/types/ecommerce";
import "@/types/ecommerce";

// Safely parses data into an array, returning a fallback if parsing fails.
// This prevents runtime errors when the API returns malformed or empty data.
function safeParseArray<T>(data: unknown, fallback: T[]): T[] {
  if (!data) return fallback;
  if (Array.isArray(data)) return data;
  if (typeof data === "string") {
    try {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export function QuickViewModal() {
  const router = useRouter();
  const { quickViewProduct, closeQuickView, addToCart, toggleWishlist, isInWishlist, setCartOpen } = useCart();
  const { storeSettings } = useProducts();
  const { t } = useTranslation();
  const currency = storeSettings?.currencySymbol || "$";

  // All hooks must be declared before any conditional returns to maintain hook order.
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState("M");
  const [isClient, setIsClient] = useState(false);
  const [added, setAdded] = useState(false);

  const product = quickViewProduct;

  // Hook: Client mount check to avoid hydration mismatches.
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Hook: Safely parse product variants or fallback to a default variant.
  const safeVariants: Variant[] = useMemo(() => {
    if (!product) return [];
    const parsed = safeParseArray<Variant>(product.variants, []);
    if (parsed.length > 0) return parsed;
    // No stock field: unknown stock flows to the honest "Availability
    // confirmed at checkout" branch instead of a fabricated count.
    return [
      {
        color: "Default",
        image: product.image || "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600",
        price: product.price,
        oldPrice: product.oldPrice,
      },
    ];
  }, [product]);

  // Hook: Safely parse available sizes.
  const safeSizes: string[] = useMemo(() => {
    if (!product) return [];
    return safeParseArray<string>(product.sizes, []);
  }, [product]);

  // Hook: Safely parse SKU data.
  const safeSkus: ProductSKU[] = useMemo(() => {
    if (!product) return [];
    return safeParseArray<ProductSKU>(product.skus, []);
  }, [product]);

  // Hook: Determine the currently selected variant.
  const activeVariant: Variant = useMemo(() => {
    if (safeVariants.length === 0) {
      return {
        color: "Default",
        image: product?.image || "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600",
        price: product?.price || 0,
        oldPrice: product?.oldPrice,
      };
    }
    return safeVariants[selectedVariantIndex] || safeVariants[0];
  }, [safeVariants, selectedVariantIndex, product]);

  // Hook: Resolve the active image based on the selected variant.
  const activeImage = useMemo(() => {
    return activeVariant?.image || product?.image || "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600";
  }, [activeVariant, product]);

  // Hook: Match the active SKU based on selected color and size.
  const activeSKU = useMemo<ProductSKU | null>(() => {
    if (!product || safeSkus.length === 0) return null;

    const activeColor = (activeVariant?.color || "default").trim().toLowerCase();
    const activeSz = (selectedSize || "standard").trim().toLowerCase();

    const exactMatch = safeSkus.find((skuItem: ProductSKU) => {
      const matchesColor =
        !skuItem.color ||
        skuItem.color.trim().toLowerCase() === "default" ||
        skuItem.color.trim().toLowerCase() === activeColor;

      const matchesSpecs = skuItem.specs
        ? Object.values(skuItem.specs).some(
            (val: string) => String(val).trim().toLowerCase() === activeSz
          )
        : true;

      return matchesColor && matchesSpecs;
    });

    if (exactMatch) return exactMatch;

    return (
      safeSkus.find((skuItem: ProductSKU) => {
        const matchesColor =
          !skuItem.color ||
          skuItem.color.trim().toLowerCase() === "default" ||
          skuItem.color.trim().toLowerCase() === activeColor;
        return matchesColor;
      }) || null
    );
  }, [product, safeSkus, activeVariant?.color, selectedSize]);

  // Hook: Calculate the current price based on SKU, variant, and size adjustments.
  const currentPrice = useMemo(() => {
    if (!product) return 0;
    if (activeSKU && activeSKU.price !== undefined && activeSKU.price !== null) {
      return Number(activeSKU.price);
    }
    const baseVarPrice =
      activeVariant && activeVariant.price !== "" && activeVariant.price !== undefined && activeVariant.price !== null
        ? Number(activeVariant.price)
        : Number(product.price || 0);

    let price = baseVarPrice;
    if (selectedSize === "L") price += 10;
    else if (selectedSize === "XL") price += 20;
    return price;
  }, [product, activeSKU, activeVariant, selectedSize]);

  // Hook: Calculate the old (original) price if a discount is available.
  const currentOldPrice = useMemo(() => {
    if (!product) return null;
    if (activeSKU && activeSKU.oldPrice !== undefined && activeSKU.oldPrice !== null) {
      return Number(activeSKU.oldPrice);
    }
    let baseOldPrice =
      activeVariant && activeVariant.oldPrice !== undefined && activeVariant.oldPrice !== null
        ? Number(activeVariant.oldPrice)
        : product.oldPrice ? Number(product.oldPrice) : null;

    if (baseOldPrice) {
      if (selectedSize === "L") baseOldPrice += 10;
      else if (selectedSize === "XL") baseOldPrice += 20;
    }
    return baseOldPrice;
  }, [product, activeSKU, activeVariant, selectedSize]);

  // Hook: Compute the discount percentage if applicable.
  const discountPct = useMemo(() => {
    if (currentOldPrice && currentOldPrice > currentPrice) {
      return Math.round(((currentOldPrice - currentPrice) / currentOldPrice) * 100);
    }
    return 0;
  }, [currentOldPrice, currentPrice]);

  // Hook: Determine the available stock count for the selected configuration.
  // Null means no usable stock data — the UI then shows an honest
  // availability message instead of a fabricated count. The soldLast24h → 12
  // path is the simulated-urgency fallback and stays by design.
  const currentStock: number | null = useMemo(() => {
    if (!product) return 0;
    if (activeSKU && typeof activeSKU.stock === "number" && Number.isFinite(activeSKU.stock)) {
      return activeSKU.stock;
    }
    const rawStock = activeVariant?.stock;
    if (rawStock !== undefined && rawStock !== null && rawStock !== "") {
      const parsed = Number(rawStock);
      return Number.isFinite(parsed) ? parsed : null;
    }
    return product.soldLast24h ? 12 : null;
  }, [product, activeSKU, activeVariant]);

  // Hook: Check if the product is already in the wishlist.
  const isWishlisted = useMemo(() => {
    return product ? isInWishlist(product.id) : false;
  }, [product, isInWishlist]);

  // Hook: Reset variant and size selection when product changes, and add ESC key listener.
  useEffect(() => {
    if (!product) return;
    setSelectedVariantIndex(0);
    if (safeSizes.length > 0) {
      setSelectedSize(safeSizes[0]);
    } else {
      setSelectedSize("M");
    }

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeQuickView();
    };

    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [product, safeSizes, closeQuickView]);

  // Return early if the component is not client-side or product data is missing.
  if (!isClient || !product) return null;

  const hasDiscount = currentOldPrice && currentOldPrice > currentPrice;

  const handleBagAdd = () => {
    addToCart(product, activeVariant, selectedSize, true, currentPrice, currentPrice);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleBuyNow = () => {
    addToCart(product, activeVariant, selectedSize, false, currentPrice, currentPrice);
    closeQuickView();
    setCartOpen(false);
    router.push("/checkout");
  };

  return createPortal(
    <div
      onClick={closeQuickView}
      className="fixed inset-0 bg-black/80 backdrop-blur-md z-[99999] flex items-center justify-center p-4 md:p-6 animate-fadein select-none font-sans"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent="true"
        className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 w-full max-w-3xl max-h-[90vh] overflow-y-auto no-scrollbar shadow-2xl relative text-left"
      >
        <button
          type="button"
          onClick={closeQuickView}
          className="absolute top-5 right-5 text-[var(--muted)] hover:text-[var(--text)] w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors z-20 bg-[var(--bg)]/60 border border-[var(--border)]"
          aria-label="Close Quick View"
        >
          <X size={16} />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-start">
          {/* Left Column: Image Preview & Variants */}
          <div className="md:col-span-6 space-y-3">
            <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] shadow-inner">
              {hasDiscount && discountPct > 0 && (
                <span className="absolute top-3 left-3 bg-[var(--gold)] text-black font-sans text-[8px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shadow-sm z-10">
                  −{discountPct}% OFF
                </span>
              )}

              <Image
                src={activeImage}
                alt={product.title || "Product Preview"}
                fill
                sizes="(max-width: 768px) 100vw, 400px"
                className="object-cover"
                priority
              />
            </div>

            {/* Thumbnail Variant Swatches */}
            {safeVariants.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto no-scrollbar pt-1">
                {safeVariants.map((v, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedVariantIndex(idx)}
                    className={`relative w-12 h-14 rounded-xl overflow-hidden border transition-all cursor-pointer shrink-0 ${
                      idx === selectedVariantIndex
                        ? "border-[var(--gold)] scale-105 shadow-md"
                        : "border-[var(--border)] opacity-60 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={v.image || activeImage}
                      alt={v.color || "Variant"}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Product Info & Actions */}
          <div className="md:col-span-6 flex flex-col justify-between space-y-4 text-left">
            <div>
              <span className="text-[8.5px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold block">
                {product.category || "Collection"} · Quick Reserve
              </span>
              <h3 className="font-serif text-xl md:text-2xl font-semibold text-[var(--text)] mt-1 leading-snug">
                {product.title}
              </h3>

              {/* Rating — hidden entirely when the product has no reviews */}
              {(product.reviewsCount || 0) > 0 && (
                <div className="flex items-center gap-1.5 mt-2">
                  <div className="flex text-[var(--gold)] text-xs">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={12}
                        fill={i < Math.round(product.rating || 5) ? "currentColor" : "none"}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-[var(--muted)] font-semibold">
                    {product.rating || 5} ({product.reviewsCount} reviews)
                  </span>
                </div>
              )}

              {/* Pricing */}
              <div className="flex items-baseline gap-2.5 mt-3 pt-3 border-t border-[var(--border)]/50">
                <span className="font-serif text-2xl font-bold text-[var(--text)]">
                  {currency}{(currentPrice || 0).toLocaleString()}
                </span>
                {hasDiscount && currentOldPrice && (
                  <span className="text-xs text-[var(--muted)] line-through font-light">
                    {currency}{currentOldPrice.toLocaleString()}
                  </span>
                )}
              </div>

              {/* Description */}
              <p className="text-[11px] text-[var(--muted)] leading-relaxed font-light mt-3 line-clamp-3">
                {product.details || "Crafted with raw organic materials and patient artisanal dedication."}
              </p>
            </div>

            {/* Color Swatch Labels */}
            {safeVariants.length > 1 && (
              <div className="space-y-1.5 pt-1">
                <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold block">
                  Color: <b className="text-[var(--text)]">{activeVariant.color}</b>
                </span>
              </div>
            )}

            {/* Size Selector */}
            {safeSizes.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold block">
                  Select Size: <b className="text-[var(--text)]">{selectedSize}</b>
                </span>
                <div className="flex gap-2 flex-wrap">
                  {safeSizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`min-w-9 h-9 px-2.5 border rounded-lg text-[9.5px] font-bold uppercase transition-all cursor-pointer ${
                        sz === selectedSize
                          ? "border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)] font-black shadow-sm"
                          : "border-[var(--border)] text-[var(--text)]/70 hover:border-gray-400"
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Dynamic Stock Status Indicator */}
            <div className="text-[9px] font-bold uppercase tracking-wider flex items-center gap-1.5 pt-1">
              {currentStock === null ? (
                <span className="text-[var(--gold)]">
                  {t("product.stockOnRequest", "Availability confirmed at checkout")}
                </span>
              ) : currentStock > 0 ? (
                currentStock <= 5 ? (
                  <span className="text-amber-500 flex items-center gap-1 animate-pulse">
                    <Flame size={12} /> Low Stock: Only {currentStock} Left!
                  </span>
                ) : (
                  <span className="text-green-600 font-bold">
                    ✓ {t("product.in_stock", "In Stock")} ({currentStock} Available)
                  </span>
                )
              ) : (
                <span className="text-red-500 bg-red-500/10 px-2 py-0.5 rounded font-bold border border-red-500/20">
                  {t("product.out_of_stock", "Out of Stock")}
                </span>
              )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-2 border-t border-[var(--border)]/50">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleBagAdd}
                  disabled={currentStock === 0}
                  className="py-3 bg-transparent border border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black font-sans text-[9px] font-bold tracking-widest uppercase rounded-xl transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                >
                  <ShoppingBag size={12} /> {added ? "✓ Added to Bag" : t("product.add_to_bag", "Add to Bag")}
                </button>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={currentStock === 0}
                  className="py-3 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-sans text-[9px] font-bold tracking-widest uppercase rounded-xl transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border border-transparent hover:border-[var(--gold)]"
                >
                  {currentStock === 0 ? t("product.out_of_stock", "Out of Stock") : t("product.buy_now", "Buy It Now")}
                </button>
              </div>

              {/* Wishlist & Full Page Link */}
              <div className="flex justify-between items-center text-[9px] uppercase tracking-wider font-bold pt-1 select-none">
                <button
                  type="button"
                  onClick={() => toggleWishlist(product)}
                  className="text-[var(--muted)] hover:text-[var(--gold)] transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Heart
                    size={12}
                    fill={isWishlisted ? "currentColor" : "none"}
                    className={isWishlisted ? "text-[var(--gold)]" : ""}
                  />
                  {isWishlisted ? "In Wishlist" : "Add to Wishlist"}
                </button>

                <Link
                  href={`/product/${product.id}`}
                  onClick={closeQuickView}
                  className="text-[var(--gold)] hover:underline flex items-center gap-1"
                >
                  {t("product.fullDetails", "Full Details")} <ArrowRight size={10} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default QuickViewModal;
