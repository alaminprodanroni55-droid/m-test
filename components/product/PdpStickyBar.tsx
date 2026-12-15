"use client";

import Image from "next/image";
import { useTranslation } from "@/context/LanguageContext";
import type { Product } from "@/types/ecommerce";
import type { SelectionModel } from "@/hooks/product/useProductSelection";
import type { PricingModel } from "@/hooks/product/useProductPricing";
import type { CartModel } from "@/hooks/product/useProductCartActions";

interface PdpStickyBarProps {
  product: Product;
  currency: string;
  showStickyBar: boolean;
  onWaitlistClick: () => void;
  sel: SelectionModel;
  pricing: PricingModel;
  cart: CartModel;
}

export function PdpStickyBar({ product, currency, showStickyBar, onWaitlistClick, sel, pricing, cart }: PdpStickyBarProps) {
  const { t } = useTranslation();
  const { added, selectedSize, setSelectedSize, selectedVariantIndex, setSelectedVariantIndex } = sel;
  const { safeVariants, activeVariant, currentStock, finalPriceWithAddons } = pricing;
  const { handleAddToCart, handleBuyNow } = cart;

  return (
    <>
      {/* Floating sticky purchase bar with vertical stacked buttons and interactive variant selectors on mobile */}
      <div
        style={{
          paddingBottom: "max(0.6rem, env(safe-area-inset-bottom, 0px))",
        }}
        className={`fixed left-0 right-0 bottom-0 bg-[var(--card-bg)]/98 backdrop-blur-md border-t border-[var(--border)] shadow-[0_-8px_25px_rgba(0,0,0,0.14)] z-50 transition-all duration-300 ease-in-out px-3 sm:px-6 md:px-12 py-2 sm:py-2.5 flex items-center justify-between select-none font-sans ${
          showStickyBar
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "translate-y-full opacity-0 pointer-events-none"
        }`}
      >
        {/* Product summary, price and fully interactive color/size selectors for mobile and desktop */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 text-left min-w-0 flex-1 mr-2.5">
          <div className="relative w-12 h-14 sm:w-14 sm:h-16 rounded-xl overflow-hidden border border-[var(--border)] bg-black shrink-0 shadow-sm">
            <Image
              src={activeVariant?.image || product.image}
              alt={product.title}
              fill
              sizes="56px"
              className="object-cover block"
              priority
            />
          </div>

          <div className="flex flex-col text-left min-w-0 space-y-1 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="font-serif text-xs md:text-sm font-semibold text-[var(--text)] truncate">
                {product.title}
              </h3>
              <span className="font-serif font-bold text-xs sm:text-sm text-[var(--gold)] font-mono shrink-0">
                {currency}{finalPriceWithAddons.toLocaleString()}
              </span>
            </div>

            {/* Interactive variant & size dropdown selectors available on both mobile and desktop */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {safeVariants.length > 1 && (
                <select
                  value={selectedVariantIndex}
                  onChange={(e) => setSelectedVariantIndex(Number(e.target.value))}
                  className="bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--gold)] rounded-lg px-2 py-0.5 text-[8.5px] sm:text-[9px] font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer max-w-[105px] truncate"
                >
                  {safeVariants.map((v, i) => (
                    <option key={i} value={i}>
                      {v.color}
                    </option>
                  ))}
                </select>
              )}

              {product.sizes && product.sizes.length > 0 && (
                <select
                  value={selectedSize}
                  onChange={(e) => setSelectedSize(e.target.value)}
                  className="bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--gold)] rounded-lg px-2 py-0.5 text-[8.5px] sm:text-[9px] font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer max-w-[75px] truncate"
                >
                  {product.sizes.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>

        {/* Action buttons: Stacked vertically on mobile, side-by-side on desktop.
            Out of stock swaps both CTAs for the waitlist button. */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1 sm:gap-2 shrink-0 w-28 sm:w-auto">
          {currentStock === 0 ? (
            <button
              type="button"
              onClick={onWaitlistClick}
              className="w-full sm:w-auto px-2.5 sm:px-5 py-1.5 sm:py-2.5 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-sans text-[8px] sm:text-[10px] font-black tracking-wider uppercase transition-all duration-300 rounded-lg sm:rounded-xl cursor-pointer shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)] whitespace-nowrap"
            >
              {t("pdp.waitlistCta", "Notify Me When Available")}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleAddToCart}
                className="w-full sm:w-auto px-2 sm:px-4 py-1.5 sm:py-2.5 bg-transparent border border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black font-sans text-[8px] sm:text-[9.5px] font-bold tracking-wider uppercase transition-all duration-300 rounded-lg sm:rounded-xl cursor-pointer shadow-xs active:scale-95 whitespace-nowrap text-center"
              >
                {added ? `✓ ${t("product.added", "Added")}` : t("product.add_to_bag", "Add to Bag")}
              </button>

              <button
                type="button"
                onClick={handleBuyNow}
                className="w-full sm:w-auto px-2.5 sm:px-5 py-1.5 sm:py-2.5 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-sans text-[8px] sm:text-[10px] font-black tracking-wider uppercase transition-all duration-300 rounded-lg sm:rounded-xl cursor-pointer shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)] whitespace-nowrap flex items-center justify-center gap-1"
              >
                <span>{t("product.buy_now", "Buy Now")}</span>
                <span className="hidden lg:inline font-mono font-black opacity-90">
                  &bull; {currency}{finalPriceWithAddons.toLocaleString()}
                </span>
                <span>➔</span>
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
