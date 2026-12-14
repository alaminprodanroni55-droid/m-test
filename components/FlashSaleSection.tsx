// components/FlashSaleSection.tsx
// This client component renders a flash sale section on the homepage.
// It displays a left column with a branded banner and a self-updating countdown
// timer (capped at 8-hour rotating slots), and a right column with a carousel
// of flash sale products (capped at 15 items). Each product card includes a
// dynamic "claimed" progress bar based on aggregated SKU/variant stock and
// sales data. The carousel supports mouse drag scrolling and keyboard navigation.

"use client";

import React, { useState, useEffect, useRef, useMemo, memo, useCallback } from "react";
import { ChevronLeft, ChevronRight, Flame, Sparkles } from "lucide-react";
import type {StoreSettings,  Product } from "@/types/ecommerce";
import { ProductCard } from "@/components/ProductCard";
import { KineticTitle } from "@/components/KineticTitle";
import { useTranslation } from "@/context/LanguageContext";
import { localizeText } from "@/lib/i18n-content";

interface FlashProduct extends Product {
  claimed: number;
  isOutOfStock: boolean;
}

interface FlashSaleConfigData {
  title?: string;
  badgeText?: string;
  endDate?: string | null;
}

interface FlashSaleSectionProps {
  products?: Product[];
  storeSettings?: StoreSettings | null;
  flashSaleConfig?: FlashSaleConfigData | null;
}

// Returns the start of the next upcoming 8-hour slot (local time:
// 08:00, 16:00, 24:00→next day 00:00). Always strictly in the future,
// so the countdown resets into a fresh 8-hour cycle instead of hitting 0.
const nextSlotTarget = (from: Date): Date => {
  const next = new Date(from);
  next.setHours(Math.floor(from.getHours() / 8) * 8 + 8, 0, 0, 0);
  return next;
};

// Memoized timer block with zero layout shift and accessible labels.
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

// Self-updating countdown timer that targets either a custom end date or
// the next 8-hour slot (default rotating timer). Unit labels and the ARIA
// announcement resolve from the locale dictionaries.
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
      return nextSlotTarget(new Date());
    };

    const calc = () => {
      const target = getTarget();
      let diff = target.getTime() - Date.now();

      if (diff <= 0) {
        diff = nextSlotTarget(new Date()).getTime() - Date.now();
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
      aria-label={t("home.flashSale.ariaEndsIn", "Flash sale ends in: {d} days, {h} hours, {m} minutes, {s} seconds")
        .replace("{d}", String(time.days))
        .replace("{h}", String(time.hours))
        .replace("{m}", String(time.minutes))
        .replace("{s}", String(time.seconds))}
      className="flex items-center justify-center lg:justify-start gap-1 sm:gap-2.5 select-none flex-nowrap max-w-full"
    >
      {time.days > 0 && (
        <>
          <TimerBlock value={time.days} label={t("home.flashSale.days", "Days")} />
          <span className="text-sm sm:text-xl text-[var(--gold)] font-bold mb-3 sm:mb-4 shrink-0">:</span>
        </>
      )}
      <TimerBlock value={time.hours} label={t("home.flashSale.hours", "Hours")} />
      <span className="text-sm sm:text-xl text-[var(--gold)] font-bold mb-3 sm:mb-4 shrink-0">:</span>
      <TimerBlock value={time.minutes} label={t("home.flashSale.mins", "Mins")} />
      <span className="text-sm sm:text-xl text-[var(--gold)] font-bold mb-3 sm:mb-4 shrink-0">:</span>
      <TimerBlock value={time.seconds} label={t("home.flashSale.secs", "Secs")} />
    </div>
  );
});
IsolatedCountdown.displayName = "IsolatedCountdown";

export function FlashSaleSection({
  products = [],
  storeSettings,
  flashSaleConfig,
}: FlashSaleSectionProps) {
  const brandName = storeSettings?.storeName || "Maison";
  const { t, language } = useTranslation();

  // Admin config seeds English defaults; treat empty or default-English
  // values as unset so the locale dictionaries apply, while genuine custom
  // text still takes precedence. A per-language translation override, when
  // present, always wins over the English base and locale dictionaries.
  const localizedTitle = localizeText(storeSettings, language, "flashTitle", "");
  const localizedBadge = localizeText(storeSettings, language, "flashBadge", "");
  const configTitle = flashSaleConfig?.title?.trim();
  const configBadge = flashSaleConfig?.badgeText?.trim();
  const sectionBadge =
    localizedBadge ||
    (configBadge && configBadge.toLowerCase() !== "limited private selection"
      ? configBadge
      : t("home.flashSale.badge", "Limited Private Selection"));
  const sectionTitle =
    localizedTitle ||
    (configTitle && configTitle.toLowerCase() !== "flash sale"
      ? configTitle
      : t("home.flashSale.title", "Flash Sale"));

  // Mouse drag scrolling state for the product carousel.
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const startXRef = useRef<number>(0);
  const scrollLeftRef = useRef<number>(0);
  const flashScrollRef = useRef<HTMLDivElement | null>(null);

  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  // Filters flash sale products, ranks the deepest discounts first, and caps
  // at 15 items for performance.
  // Aggregates total stock from SKUs or variants to compute the "claimed" percentage.
  const flashProducts: FlashProduct[] = useMemo(() => {
    const discountPct = (p: Product): number => {
      const oldPrice = Number(p.oldPrice) || 0;
      const price = Number(p.price) || 0;
      return oldPrice > price && price > 0 ? (oldPrice - price) / oldPrice : 0;
    };

    const raw = products
      .filter((p) => p.isFlashSale === true)
      .sort((a, b) => discountPct(b) - discountPct(a))
      .slice(0, 15); // Cap at 15 products for performance.

    return raw.map((p) => {
      let totalAvailableStock = 0;

      // Priority 1: Aggregate stock from SKU matrix if present.
      if (p.skus && Array.isArray(p.skus) && p.skus.length > 0) {
        totalAvailableStock = p.skus.reduce((sum, sku) => sum + (Number(sku.stock) || 0), 0);
      }
      // Priority 2: Aggregate stock from variants.
      else if (p.variants && Array.isArray(p.variants) && p.variants.length > 0) {
        totalAvailableStock = p.variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
      }
      // Fallback if no variants are defined.
      else {
        totalAvailableStock = 20;
      }

      const soldCount = p.soldLast24h ?? 12;
      const totalEstimate = totalAvailableStock + soldCount;
      const dynamicClaimed =
        totalEstimate > 0
          ? Math.min(100, Math.max(35, Math.round((soldCount / totalEstimate) * 100)))
          : 75;

      const isOutOfStock = totalAvailableStock === 0;

      return {
        ...p,
        claimed: isOutOfStock ? 100 : dynamicClaimed,
        isOutOfStock,
      };
    });
  }, [products]);

  const scrollByDirection = (dir: "left" | "right") => {
    if (!flashScrollRef.current) return;
    triggerHaptic();
    const { scrollLeft, clientWidth } = flashScrollRef.current;
    flashScrollRef.current.scrollTo({
      left: dir === "left" ? scrollLeft - clientWidth * 0.75 : scrollLeft + clientWidth * 0.75,
      behavior: "smooth",
    });
  };

  // Mouse drag event handlers for desktop drag-to-scroll.
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!flashScrollRef.current) return;
    setIsMouseDown(true);
    setHasMoved(false);
    startXRef.current = e.pageX - flashScrollRef.current.offsetLeft;
    scrollLeftRef.current = flashScrollRef.current.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isMouseDown || !flashScrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - flashScrollRef.current.offsetLeft;
    const walk = (x - startXRef.current) * 1.4;
    if (Math.abs(walk) > 6) {
      setHasMoved(true);
    }
    flashScrollRef.current.scrollLeft = scrollLeftRef.current - walk;
  };

  const handleMouseUpOrLeave = () => {
    setIsMouseDown(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollByDirection("left");
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollByDirection("right");
    }
  };

  if (flashProducts.length === 0) return null;

  return (
    <section className={`pt-12 pb-6 w-full max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16 select-none font-sans text-left animate-fadein`}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-[var(--card-bg)] border border-[var(--border)] rounded-[2.5rem] overflow-hidden p-6 md:p-10 shadow-sm relative">
        {/* Left column: branded banner and isolated countdown timer */}
        <div className="lg:col-span-4 flex flex-col justify-center items-center lg:items-start text-center lg:text-left border-b lg:border-b-0 lg:border-r border-[var(--border)]/60 pb-8 lg:pb-0 lg:pr-8">
          <span className="inline-flex items-center gap-1.5 bg-red-500/10 text-red-500 font-sans text-[9px] font-bold tracking-[0.25em] uppercase px-3.5 py-1.5 rounded-full mb-4 border border-red-500/20">
            <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
            {sectionBadge}
          </span>

          <h2 className="text-3xl md:text-4xl font-serif font-normal tracking-wide leading-tight mb-4 text-[var(--text)]">
            <KineticTitle
              text={brandName}
              as="span"
              className="block text-[var(--text)]"
              delay={0.05}
            />
            <KineticTitle
              text={sectionTitle}
              as="span"
              className="block text-[var(--gold)] font-medium mt-1"
              delay={0.16}
            />
          </h2>

          <p className="text-xs text-[var(--muted)] font-light leading-relaxed mb-6 max-w-xs">
            {t("home.flashSale.description", "Exclusive private atelier drops with limited quantities and complimentary insured delivery.")}
          </p>

          <IsolatedCountdown targetDate={flashSaleConfig?.endDate} />
        </div>

        {/* Right column: product carousel with claimed stock progress bars */}
        <div className="lg:col-span-8 relative flex flex-col justify-between">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[8.5px] uppercase tracking-widest text-[var(--gold)] font-bold flex items-center gap-1">
              <Sparkles size={11} className="animate-pulse" />
              {t("home.flashSale.itemsOnPrivateSale", "{count} Items on Private Sale").replace("{count}", String(flashProducts.length))}
            </span>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => scrollByDirection("left")}
                className="border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)] hover:text-[var(--gold)] w-8 h-8 rounded-full flex items-center justify-center cursor-pointer bg-[var(--card-bg)] shadow-sm active:scale-95 transition-all"
                aria-label={t("home.flashSale.ariaPrevious", "Previous flash products")}
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => scrollByDirection("right")}
                className="border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)] hover:text-[var(--gold)] w-8 h-8 rounded-full flex items-center justify-center cursor-pointer bg-[var(--card-bg)] shadow-sm active:scale-95 transition-all"
                aria-label={t("home.flashSale.ariaNext", "Next flash products")}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <div
            tabIndex={0}
            ref={flashScrollRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUpOrLeave}
            onMouseLeave={handleMouseUpOrLeave}
            onKeyDown={handleKeyDown}
            role="region"
            aria-label={t("home.flashSale.ariaCarousel", "Flash sale products carousel")}
            className={`flex overflow-x-auto scroll-smooth gap-4 md:gap-6 pb-4 no-scrollbar snap-x snap-mandatory focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/40 rounded-2xl ${
              isMouseDown ? "cursor-grabbing select-none" : "cursor-grab"
            }`}
          >
            {flashProducts.map((prod) => (
              <div
                key={prod.id}
                onClick={(e) => {
                  if (hasMoved) {
                    e.preventDefault();
                    e.stopPropagation();
                  }
                }}
                className="min-w-[240px] sm:min-w-[280px] md:min-w-[320px] snap-start shrink-0 flex flex-col justify-between relative"
              >
                {/* Out-of-stock overlay badge */}
                {prod.isOutOfStock && (
                  <span className="absolute top-3 left-3 z-30 bg-red-600/90 backdrop-blur-md text-white text-[8px] uppercase tracking-widest font-black px-2.5 py-1 rounded shadow-lg">
                    {t("home.flashSale.fullyReserved", "Fully Reserved")}
                  </span>
                )}

                <ProductCard product={prod} />

                {/* Dynamic claimed stock progress bar */}
                <div className="mt-4 px-1">
                  <div className="flex justify-between text-[8.5px] uppercase tracking-widest text-[var(--muted)] font-bold mb-1.5">
                    <span className="flex items-center gap-1">
                      <Flame size={12} className="text-amber-500 animate-pulse" />
                      {prod.isOutOfStock ? t("home.flashSale.stockDepleted", "Stock Depleted") : t("home.flashSale.limitedBatch", "Limited Batch")}
                    </span>
                    <span className={prod.isOutOfStock ? "text-red-500 font-bold" : "text-amber-600 font-bold"}>
                      {t("home.flashSale.percentClaimed", "{count}% Claimed").replace("{count}", String(prod.claimed))}
                    </span>
                  </div>

                  <div className="w-full h-1.5 bg-[var(--border)]/80 rounded-full overflow-hidden shadow-inner">
                    <div
                      style={{ width: `${prod.claimed}%` }}
                      className={`h-full rounded-full transition-all duration-700 ${
                        prod.isOutOfStock
                          ? "bg-red-500"
                          : "bg-gradient-to-r from-[var(--gold)] via-amber-500 to-red-500"
                      }`}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default FlashSaleSection;
