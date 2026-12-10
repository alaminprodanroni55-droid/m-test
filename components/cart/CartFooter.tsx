// components/cart/CartFooter.tsx
//
// Checkout footer: savings summary, total and secure checkout action.

"use client";

import type { FC } from "react";
import Link from "next/link";
import { Sparkles, Tag, Truck, Lock } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";
import { findMatchingSKU } from "@/lib/cartCalculations";
import type { PricingSummaryResult } from "@/lib/cartCalculations";


// ─── Cart Footer ──────────────────────────────────────────────────────
// Shows the pricing summary, savings breakdown, inventory guard, and checkout button.
interface CartFooterProps {
  pricing: PricingSummaryResult;
  setCartOpen: (open: boolean) => void;
}

export const CartFooter: FC<CartFooterProps> = ({ pricing, setCartOpen }) => {
  const { cart } = useCart();
  const { products, storeSettings } = useProducts();
  const { showToast } = useFeedback();
  const currency = storeSettings?.currencySymbol || "$";
  const { t } = useTranslation();

  // Accurately evaluate inventory stock across SKUs and variants. Unknown
  // stock (missing or non-numeric data) is treated as available — never as
  // a fabricated allowance.
  const hasOutOfStockItem = cart.some((item) => {
    const prod = products.find((p) => p.id === item.id);
    if (!prod) return false;

    let stock: number | null = null;
    if (prod.skus && Array.isArray(prod.skus) && prod.skus.length > 0) {
      const matched = findMatchingSKU(prod.skus, item.color, item.size);
      if (matched && typeof matched.stock === "number") {
        stock = matched.stock;
      }
    } else if (prod.variants) {
      const v = (prod.variants as unknown as { color?: string; stock?: number | string }[]).find(
        (x) => (x.color || "").toLowerCase() === (item.color || "").toLowerCase()
      );
      if (v && typeof v.stock === "number") stock = v.stock;
    }

    return stock !== null && (stock <= 0 || item.quantity > stock);
  });

  return (
    <div className="p-5 border-t border-[var(--border)] bg-[var(--bg)] font-sans text-left select-none">
      <div className="flex flex-col gap-2 mb-4 text-xs border-b border-[var(--border)]/60 pb-3 space-y-1 text-left">
        {pricing.totalOfferSavings > 0 && (
          <div className="flex justify-between items-center text-[var(--muted)] font-sans">
            <span>{t("cart.originalTotal", "Original Total")}</span>
            <span className="line-through font-mono">
              {currency}{pricing.originalGrossTotal.toLocaleString()}
            </span>
          </div>
        )}

        {pricing.isFreeShippingUnlocked && (
          <div className="flex justify-between items-center text-green-600 font-bold font-sans">
            <span className="flex items-center gap-1.5">
              <Truck size={12} /> {t("cart.freeShippingLabel", "Free Worldwide Shipping")}
            </span>
            <span className="uppercase tracking-wider font-extrabold text-[10px]">{t("cart.free", "FREE")}</span>
          </div>
        )}

        {pricing.bundleSavings > 0 && (
          <div className="flex justify-between items-center text-green-600 font-bold font-sans">
            <span className="flex items-center gap-1">
              <Tag size={11} /> {t("cart.bundleSavings", "Bundle Volume Savings")}
            </span>
            <span className="font-mono">-{currency}{pricing.bundleSavings.toLocaleString()}</span>
          </div>
        )}

        {pricing.stylingSavings > 0 && (
          <div className="flex justify-between items-center text-green-600 font-bold font-sans">
            <span className="flex items-center gap-1">
              <Sparkles size={11} /> {t("cart.completeLook", "Complete Look Discount")}
            </span>
            <span className="font-mono">-{currency}{pricing.stylingSavings.toLocaleString()}</span>
          </div>
        )}

        {pricing.tier2Savings > 0 && (
          <div className="flex justify-between items-center text-green-600 font-bold font-sans">
            <span>{t("cart.milestoneReward", "Cart Milestone Reward ({percent}% Off)").replace("{percent}", String(pricing.tier2DiscountPct))}</span>
            <span className="font-mono">-{currency}{pricing.tier2Savings.toLocaleString()}</span>
          </div>
        )}

        {pricing.totalOfferSavings > 0 && (
          <div className="bg-green-500/10 border border-green-500/25 p-2 rounded-xl text-green-600 font-bold text-[9.5px] uppercase tracking-wider flex justify-between items-center animate-pulse mt-1">
            <span>{t("cart.savingsUnlocked", "🎉 TOTAL SAVINGS UNLOCKED:")}</span>
            <span className="font-mono font-black">
              {t("cart.saveAmount", "SAVE {amount}!").replace("{amount}", `${currency}${pricing.totalOfferSavings.toLocaleString()}`)}
            </span>
          </div>
        )}

        <div className="flex justify-between items-baseline border-t border-dashed border-[var(--border)]/40 pt-2.5 mt-1.5">
          <span className="text-xs uppercase tracking-widest text-[var(--muted)] font-semibold">{t("cart.subtotal", "SUBTOTAL")}</span>
          <span className="text-2xl font-black text-[var(--text)] font-serif">
            {currency}{pricing.finalSubtotalAfterOffers.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="space-y-3 pt-1">
        {hasOutOfStockItem && (
          <div className="p-2.5 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 text-[9.5px] font-bold text-center animate-pulse">
            {t("cart.outOfStockWarning", "⚠️ Some items are out of stock. Please remove or update them to proceed.")}
          </div>
        )}

        <Link
          href={hasOutOfStockItem ? "#" : "/checkout"}
          onClick={(e) => {
            if (hasOutOfStockItem) {
              e.preventDefault();
              showToast(t("cart.outOfStockToast", "Please remove or update out-of-stock items before checkout."), "error");
              return;
            }
            if (typeof window !== "undefined" && "vibrate" in navigator) {
              try {
                navigator.vibrate(15);
              } catch {}
            }
            setCartOpen(false);
          }}
          className={`w-full py-4 font-sans text-xs font-black tracking-widest uppercase transition-all duration-300 rounded-2xl shadow-xl flex items-center justify-center gap-2 border ${
            hasOutOfStockItem
              ? "bg-stone-800 text-stone-500 border-stone-700 cursor-not-allowed opacity-60"
              : "bg-[var(--gold)] text-black hover:bg-white border-transparent hover:border-[var(--gold)] active:scale-95 cursor-pointer"
          }`}
        >
          <span>{hasOutOfStockItem ? t("cart.checkoutBlocked", "Checkout Blocked (Out of Stock)") : t("cart.checkoutCta", "Proceed to Checkout")}</span>
          <span className="font-mono font-bold opacity-90">
            • {currency}{pricing.finalSubtotalAfterOffers.toLocaleString()}
          </span>
          {!hasOutOfStockItem && <span className="group-hover:translate-x-1 transition-transform">➔</span>}
        </Link>

        <div className="flex flex-col items-center justify-center gap-1.5 text-center select-none">
          <div className="flex items-center gap-1.5 text-[8.5px] sm:text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold">
            <Lock size={11} className="text-green-500 shrink-0" />
            <span>{t("cart.sslNote", "256-Bit SSL Encrypted & Guaranteed Checkout")}</span>
          </div>

          <div className="flex items-center gap-1.5 opacity-60 hover:opacity-100 transition-opacity flex-wrap justify-center">
            {["VISA", "MC", "AMEX", "PAYPAL", "APPLE PAY"].map((badge) => (
              <span
                key={badge}
                className="text-[6.5px] font-mono font-black tracking-widest uppercase px-1.5 py-0.5 border border-[var(--border)] rounded bg-[var(--card-bg)] text-[var(--text)]"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
