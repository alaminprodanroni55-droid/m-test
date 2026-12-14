// components/DealOfDaySection.tsx
// This client component displays a "Deal of the Day" product section on the homepage.
// It features a 3D interactive product card with tilt effects, variant and size selection,
// a self-updating countdown timer, real-time pricing with discount calculations, and
// quick add-to-cart / buy now actions. The component supports product-level configuration
// for the deal badge and custom end date, and falls back to a default daily countdown.

"use client";

import React, { useState, useEffect, useMemo, memo, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flame, Heart, ShoppingBag, Zap, Check, ShieldCheck } from "lucide-react";
import type {StoreSettings,  Product, Variant, ProductSKU } from "@/types/ecommerce";
import { useCart } from "@/context/CartContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";
import { localizeText } from "@/lib/i18n-content";
import { getDynamicPrice } from "@/lib/data";

interface DealOfDayConfigData {
  dealBadge?: string;
  dealEndDate?: string | null;
}

interface DealOfDaySectionProps {
  products?: Product[];
  storeSettings?: StoreSettings | null;
  flashSaleConfig?: DealOfDayConfigData | null;
}

// Safely parses JSON data to an array or returns the fallback.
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

// Memoized timer block for displaying countdown units (hours, minutes, seconds).
const TimerBlock = memo(({ value, label }: { value: number; label: string }) => (
  <div className="flex flex-col items-center shrink-0">
    <span className="bg-[var(--bg)]/50 border border-[var(--gold)]/30 text-[var(--text)] font-semibold text-lg sm:text-2xl w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl flex items-center justify-center font-serif shadow-sm tabular-nums">
      {String(value).padStart(2, "0")}
    </span>
    <span className="text-[7.5px] sm:text-[8px] uppercase tracking-[0.15em] sm:tracking-[0.2em] text-[var(--muted)] mt-1.5 font-bold">
      {label}
    </span>
  </div>
));
TimerBlock.displayName = "TimerBlock";

// Self-updating countdown timer that computes time remaining to a target date.
// If no target date is provided, it counts down to midnight of the current day.
const IsolatedCountdown = memo(({ targetDate }: { targetDate?: string | null }) => {
  const { t } = useTranslation();
  const [time, setTime] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const getTarget = (): Date => {
      if (targetDate && targetDate.trim()) {
        const parsed = new Date(targetDate);
        if (!isNaN(parsed.getTime()) && parsed.getTime() > Date.now()) {
          return parsed;
        }
      }
      const now = new Date();
      const next = new Date(now);
      next.setHours(23, 59, 59, 999); // Default: countdown to midnight.
      return next;
    };

    const calc = () => {
      const target = getTarget();
      let diff = target.getTime() - Date.now();

      if (diff <= 0) {
        const now = new Date();
        const next = new Date(now);
        next.setHours(23, 59, 59, 999);
        diff = next.getTime() - Date.now();
      }

      setTime({
        days: Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24))),
        hours: Math.max(0, Math.floor((diff / (1000 * 60 * 60)) % 24)),
        minutes: Math.max(0, Math.floor((diff / (1000 * 60)) % 60)),
        seconds: Math.max(0, Math.floor((diff / 1000) % 60)),
      });
    };

    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={t("home.dealOfDay.ariaEndsIn", "Deal of the day ends in: {d} days, {h} hours, {m} minutes, {s} seconds")
        .replace("{d}", String(time.days))
        .replace("{h}", String(time.hours))
        .replace("{m}", String(time.minutes))
        .replace("{s}", String(time.seconds))}
      className="flex items-center justify-center gap-1 sm:gap-2.5 select-none flex-nowrap max-w-full"
    >
      {time.days > 0 && (
        <>
          <TimerBlock value={time.days} label={t("home.dealOfDay.days", "Days")} />
          <span className="text-sm sm:text-xl text-[var(--gold)] font-bold mb-3 sm:mb-4 shrink-0">:</span>
        </>
      )}
      <TimerBlock value={time.hours} label={t("home.dealOfDay.hours", "Hours")} />
      <span className="text-sm sm:text-xl text-[var(--gold)] font-bold mb-3 sm:mb-4 shrink-0">:</span>
      <TimerBlock value={time.minutes} label={t("home.dealOfDay.mins", "Mins")} />
      <span className="text-sm sm:text-xl text-[var(--gold)] font-bold mb-3 sm:mb-4 shrink-0">:</span>
      <TimerBlock value={time.seconds} label={t("home.dealOfDay.secs", "Secs")} />
    </div>
  );
});
IsolatedCountdown.displayName = "IsolatedCountdown";

export function DealOfDaySection({
  products = [],
  storeSettings,
  flashSaleConfig,
}: DealOfDaySectionProps) {
  const router = useRouter();
  const { addToCart, toggleWishlist, isInWishlist, setCartOpen } = useCart();
  const { showToast } = useFeedback();
  const { t, language } = useTranslation();

  const currency = storeSettings?.currencySymbol || "$";

  // State for variant and size selection.
  const [selectedVariantIndex, setSelectedVariantIndex] = useState<number>(0);
  const [selectedSize, setSelectedSize] = useState<string>("M");
  const [isAdded, setIsAdded] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // 3D parallax tilt styles for the product image.
  const [tiltStyle, setTiltStyle] = useState<React.CSSProperties>({
    transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
    transition: "transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
  });

  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  // Detect reduced motion preference to disable tilt effects.
  useEffect(() => {
    if (typeof window !== "undefined") {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      setPrefersReducedMotion(mq.matches);

      const motionHandler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
      mq.addEventListener("change", motionHandler);
      return () => mq.removeEventListener("change", motionHandler);
    }
  }, []);

  // Select the deal product: only an explicitly flagged product qualifies.
  // Without a flag the section renders nothing instead of promoting an
  // arbitrary catalog item into a fabricated "Deal of the Day".
  const dealProduct = useMemo(() => {
    return products.find((p) => p.isDealOfTheDay === true) || null;
  }, [products]);

  // Localized deal title (per-language DB override with English fallback).
  const localizedDealTitle = useMemo(
    () => (dealProduct ? localizeText(dealProduct, language, "title", dealProduct.title) : ""),
    [dealProduct, language]
  );

  // Safely parse variants, sizes, and SKUs from the product.
  const safeVariants: Variant[] = useMemo(() => {
    if (!dealProduct) return [];
    const parsed = safeParseArray<Variant>(dealProduct.variants, []);
    if (parsed.length > 0) return parsed;
    return [
      {
        color: "Default",
        image: dealProduct.image,
        price: dealProduct.price,
        oldPrice: dealProduct.oldPrice,
        stock: 35,
      },
    ];
  }, [dealProduct]);

  const safeSizes: string[] = useMemo(() => {
    if (!dealProduct) return [];
    return safeParseArray<string>(dealProduct.sizes, []);
  }, [dealProduct]);

  const safeSkus: ProductSKU[] = useMemo(() => {
    if (!dealProduct) return [];
    return safeParseArray<ProductSKU>(dealProduct.skus, []);
  }, [dealProduct]);

  // Reset selection state when the deal product changes.
  useEffect(() => {
    setSelectedVariantIndex(0);
    if (safeSizes.length > 0) {
      setSelectedSize(safeSizes[0]);
    } else {
      setSelectedSize("M");
    }
  }, [dealProduct, safeSizes]);

  // Resolve the currently selected variant.
  const currentVariant: Variant = useMemo(() => {
    return safeVariants[selectedVariantIndex] || safeVariants[0] || { color: "Default", image: dealProduct?.image || "" };
  }, [safeVariants, selectedVariantIndex, dealProduct]);

  // Resolve the matching SKU (combo matrix) for the selected variant and size.
  const activeSKU = useMemo<ProductSKU | null>(() => {
    if (safeSkus.length === 0) return null;
    const color = (currentVariant.color || "default").trim().toLowerCase();
    const size = (selectedSize || "standard").trim().toLowerCase();

    return (
      safeSkus.find((s) => {
        const sColor = (s.color || "default").trim().toLowerCase();
        const matchesColor = sColor === "default" || sColor === color;
        const matchesSize = s.specs
          ? Object.values(s.specs).some((val) => String(val).trim().toLowerCase() === size)
          : true;
        return matchesColor && matchesSize;
      }) ||
      safeSkus.find((s) => (s.color || "default").trim().toLowerCase() === color) ||
      null
    );
  }, [safeSkus, currentVariant.color, selectedSize]);

  // Calculate the active price from SKU, variant, or dynamic function.
  // Catalog data is the single source of price — no hardcoded size premiums.
  const activePrice = useMemo(() => {
    if (activeSKU && typeof activeSKU.price === "number") {
      return Number(activeSKU.price);
    }
    if (currentVariant.price !== undefined && currentVariant.price !== null && currentVariant.price !== "") {
      return Number(currentVariant.price);
    }
    return dealProduct ? getDynamicPrice(dealProduct, selectedVariantIndex, selectedSize) : 0;
  }, [activeSKU, currentVariant.price, dealProduct, selectedVariantIndex, selectedSize]);

  // Calculate the old price for discount display.
  const activeOldPrice = useMemo(() => {
    if (activeSKU && typeof activeSKU.oldPrice === "number") {
      return Number(activeSKU.oldPrice);
    }
    if (currentVariant.oldPrice !== undefined && currentVariant.oldPrice !== null) {
      return Number(currentVariant.oldPrice);
    }
    return dealProduct?.oldPrice ? Number(dealProduct.oldPrice) : null;
  }, [activeSKU, currentVariant.oldPrice, dealProduct?.oldPrice]);

  // Calculate available stock for the selected configuration.
  const currentStock = useMemo(() => {
    if (!dealProduct) return 0;
    if (activeSKU && typeof activeSKU.stock === "number" && !isNaN(activeSKU.stock)) {
      return Number(activeSKU.stock);
    }
    if (currentVariant.stock !== undefined && currentVariant.stock !== null && currentVariant.stock !== "") {
      return Number(currentVariant.stock);
    }
    return dealProduct.soldLast24h ? 12 : 35;
  }, [dealProduct, activeSKU, currentVariant.stock]);

  if (!dealProduct) return null;

  // Admin config seeds English defaults; treat empty or default-English
  // values as unset so the locale dictionary applies, while genuine custom
  // text still takes precedence. A per-language translation override, when
  // present, always wins over the English base and locale dictionaries.
  const localizedDealBadge = localizeText(storeSettings, language, "dealBadge", "");
  const configDealBadge = flashSaleConfig?.dealBadge?.trim();
  const sectionDealBadge =
    localizedDealBadge ||
    (configDealBadge && configDealBadge.toLowerCase() !== "deal of the day"
      ? configDealBadge
      : t("home.dealOfDay.badge", "Deal of the Day"));

  const hasDiscount = activeOldPrice && activeOldPrice > activePrice;
  const discountPct = hasDiscount
    ? Math.round(((activeOldPrice! - activePrice) / activeOldPrice!) * 100)
    : null;
  const savingsAmount = hasDiscount ? activeOldPrice! - activePrice : 0;

  const isWishlisted = isInWishlist(dealProduct.id);
  const displayImage = currentVariant.image || dealProduct.image;

  // 3D tilt handlers for mouse and touch interactions.
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -14;
    const rotateY = ((x - centerX) / centerX) * 14;

    setTiltStyle({
      transform: `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.05, 1.05, 1.05)`,
      transition: "transform 0.1s linear",
    });
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.touches.length === 0) return;
    const touch = e.touches[0];
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -10;
    const rotateY = ((x - centerX) / centerX) * 10;

    setTiltStyle({
      transform: `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.03, 1.03, 1.03)`,
      transition: "transform 0.1s linear",
    });
  };

  const handleResetTilt = () => {
    setTiltStyle({
      transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
      transition: "transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
    });
  };

  // Quick add to cart with haptic feedback and toast notification.
  const handleQuickAdd = () => {
    if (currentStock === 0) return;
    triggerHaptic();
    addToCart(dealProduct, currentVariant, selectedSize, true, activePrice, activeOldPrice);
    setIsAdded(true);
    showToast(
      t("home.dealOfDay.addedToast", 'Added "{title}" ({color}) to bag!')
        .replace("{title}", localizedDealTitle)
        .replace("{color}", currentVariant.color),
      "success"
    );
    setTimeout(() => setIsAdded(false), 2000);
  };

  // Direct buy: add to cart and redirect to checkout.
  const handleDirectBuy = () => {
    if (currentStock === 0) return;
    triggerHaptic();
    addToCart(dealProduct, currentVariant, selectedSize, false, activePrice, activeOldPrice);
    setCartOpen(false);
    router.push("/checkout");
  };

  return (
    <section className="py-12 md:py-16 px-4 md:px-8 max-w-4xl mx-auto w-full select-none font-sans text-center animate-fadein">
      <div className="bg-[var(--card-bg)] border border-[var(--border)] hover:border-[var(--gold)]/40 rounded-[2.5rem] p-6 sm:p-10 md:p-12 shadow-sm flex flex-col items-center relative overflow-hidden transition-all duration-300">
        
        {/* Interactive 3D image container with tilt effect */}
        <div
          onMouseMove={handleMouseMove}
          onMouseLeave={handleResetTilt}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleResetTilt}
          style={tiltStyle}
          className="relative w-52 h-52 sm:w-64 sm:h-64 md:w-72 md:h-72 mb-6 flex items-center justify-center cursor-pointer touch-none"
        >
          {discountPct && (
            <div className="absolute top-2 left-2 z-20 bg-red-600 text-white font-sans text-[9px] sm:text-[10px] font-black px-3 py-1 rounded-full shadow-lg animate-pulse">
              {t("home.dealOfDay.percentOff", "−{count}% OFF").replace("{count}", String(discountPct))}
            </div>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(dealProduct);
            }}
            aria-label={t("home.dealOfDay.ariaWishlist", "Save deal to wishlist")}
            className={`absolute top-2 right-2 z-20 w-9 h-9 rounded-full border backdrop-blur-md flex items-center justify-center transition-all active:scale-95 ${
              isWishlisted
                ? "bg-[var(--gold)] border-[var(--gold)] text-black"
                : "bg-black/60 border-white/20 text-white hover:text-[var(--gold)]"
            }`}
          >
            <Heart size={14} fill={isWishlisted ? "currentColor" : "none"} />
          </button>

          <Link href={`/product/${dealProduct.id}`} className="relative w-full h-full block">
            <Image
              key={displayImage}
              src={displayImage}
              alt={localizedDealTitle}
              fill
              sizes="(max-width: 640px) 208px, (max-width: 768px) 256px, 288px"
              className="object-contain rounded-2xl drop-shadow-2xl animate-fadein"
              priority
            />
          </Link>
        </div>

        {/* Badge and title */}
        <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[var(--gold)]/10 border border-[var(--gold)]/30 text-[var(--gold)] text-[9px] uppercase tracking-widest font-black mb-3.5 shadow-sm">
          <Flame size={12} className="text-amber-500 animate-pulse" />
          <span>{sectionDealBadge}</span>
        </div>

        <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif text-[var(--text)] font-semibold leading-tight max-w-xl">
          <Link
            href={`/product/${dealProduct.id}`}
            onClick={triggerHaptic}
            className="hover:text-[var(--gold)] transition-colors"
          >
            {localizedDealTitle}
          </Link>
        </h2>

        <p className="text-xs text-[var(--muted)] mt-2 mb-5 max-w-md font-light leading-relaxed line-clamp-2">
          {localizeText(dealProduct, language, "details", dealProduct.details || "Exclusive limited-time single piece reservation from our private master collection.")}
        </p>

        {/* Live pricing and savings info */}
        <div className="flex flex-col items-center gap-1 mb-5">
          <div className="flex items-baseline gap-3 font-serif">
            <span key={activePrice} className="text-3xl sm:text-4xl font-bold text-[var(--gold)] animate-fadein font-mono">
              {currency}{activePrice.toLocaleString()}
            </span>
            {hasDiscount && (
              <span key={`old-${activeOldPrice}`} className="text-sm sm:text-base text-[var(--muted)] line-through font-light animate-fadein font-mono">
                {currency}{activeOldPrice!.toLocaleString()}
              </span>
            )}
          </div>

          {hasDiscount && (
            <span className="text-[9px] font-bold text-green-600 bg-green-500/10 px-2.5 py-0.5 rounded-full uppercase tracking-wider border border-green-500/20">
              🎉 {t("home.dealOfDay.instantSavings", "Instant Savings: {amount} ({count}% Off)")
              .replace("{amount}", `${currency}${savingsAmount.toLocaleString()}`)
              .replace("{count}", String(discountPct))}
            </span>
          )}
        </div>

        {/* Variant/color swatches */}
        {safeVariants.length > 1 && (
          <div className="mb-5 space-y-2">
            <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold block">
              {t("home.dealOfDay.colorLabel", "Color:")} <b className="text-[var(--text)]">{currentVariant.color}</b>
            </span>
            <div className="flex gap-2.5 justify-center flex-wrap">
              {safeVariants.map((v, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    triggerHaptic();
                    setSelectedVariantIndex(i);
                  }}
                  aria-pressed={i === selectedVariantIndex}
                  className={`relative w-10 h-12 rounded-xl overflow-hidden border-2 transition-all cursor-pointer p-0.5 ${
                    i === selectedVariantIndex
                      ? "border-[var(--gold)] scale-110 shadow-md ring-2 ring-[var(--gold)]/30"
                      : "border-[var(--border)] opacity-60 hover:opacity-100"
                  }`}
                  title={v.color}
                >
                  <Image
                    src={v.image || dealProduct.image}
                    alt={v.color || "Variant"}
                    fill
                    sizes="48px"
                    className="object-cover rounded-lg"
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Size selector */}
        {safeSizes.length > 0 && (
          <div className="mb-6 space-y-2">
            <span className="text-[8.5px] uppercase tracking-wider text-[var(--muted)] font-bold block">
              {t("home.dealOfDay.selectSizeLabel", "Select Size:")} <strong className="text-[var(--text)]">{selectedSize}</strong>
            </span>
            <div className="flex gap-2 justify-center flex-wrap">
              {safeSizes.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => {
                    triggerHaptic();
                    setSelectedSize(sz);
                  }}
                  aria-pressed={selectedSize === sz}
                  className={`min-w-10 px-3 py-1.5 rounded-xl border text-[9.5px] font-bold uppercase transition-all cursor-pointer ${
                    selectedSize === sz
                      ? "border-[var(--gold)] bg-[var(--gold)] text-black font-black shadow-md scale-105"
                      : "border-[var(--border)] text-[var(--text)]/70 hover:border-[var(--gold)] bg-[var(--bg)]"
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Self-updating countdown timer */}
        <div className="mb-8 w-full flex justify-center">
          <IsolatedCountdown targetDate={flashSaleConfig?.dealEndDate} />
        </div>

        {/* Action buttons with proper stock handling */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-md justify-center">
          <button
            type="button"
            disabled={currentStock === 0}
            onClick={handleQuickAdd}
            className={`w-full sm:w-1/2 py-3.5 rounded-xl font-sans text-[9.5px] font-bold uppercase tracking-widest transition-all cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed ${
              isAdded
                ? "bg-green-600 text-white border border-green-600 font-black scale-105"
                : "bg-transparent border border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black"
            }`}
          >
            {isAdded ? (
              <>
                <Check size={13} /> {t("home.dealOfDay.addedToBag", "Added to Bag")}
              </>
            ) : currentStock === 0 ? (
              <>{t("home.dealOfDay.soldOut", "Sold Out")}</>
            ) : (
              <>
                <ShoppingBag size={13} /> {t("home.dealOfDay.addToBag", "Add to Bag")}
              </>
            )}
          </button>

          <button
            type="button"
            disabled={currentStock === 0}
            onClick={handleDirectBuy}
            className="w-full sm:w-1/2 py-3.5 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-sans text-[9.5px] font-black tracking-widest uppercase transition-all rounded-xl cursor-pointer active:scale-95 shadow-lg border border-transparent hover:border-[var(--gold)] flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {currentStock === 0 ? t("home.dealOfDay.fullyReserved", "Fully Reserved") : <><Zap size={13} /> {t("home.dealOfDay.buyItNow", "Buy It Now")} ➔</>}
          </button>
        </div>

        {/* Footer stock status and assurance */}
        <div className="flex items-center gap-4 text-[8.5px] uppercase tracking-wider text-[var(--muted)] font-medium pt-6 mt-6 border-t border-[var(--border)]/40 justify-center flex-wrap">
          <span className={`flex items-center gap-1 font-bold ${
            currentStock === 0 ? "text-red-500" : currentStock <= 5 ? "text-amber-500 animate-pulse" : "text-green-600"
          }`}>
            <ShieldCheck size={12} />
            {currentStock === 0
              ? t("home.dealOfDay.variantOutOfStock", "This Variant is Out of Stock")
              : currentStock <= 5
              ? t("home.dealOfDay.lowStock", "Low Stock: Only {count} Left in {color}!")
                  .replace("{count}", String(currentStock))
                  .replace("{color}", currentVariant.color)
              : t("home.dealOfDay.inStock", "In Stock ({count} Available)").replace("{count}", String(currentStock))}
          </span>
          <span>&bull;</span>
          <span>{t("home.dealOfDay.freeShipping", "Complimentary Insured Shipping")}</span>
        </div>

      </div>
    </section>
  );
}

export default DealOfDaySection;
