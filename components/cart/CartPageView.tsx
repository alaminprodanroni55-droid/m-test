// components/cart/CartPageView.tsx
//
// Full-page shopping bag: the same pricing pipeline, progress bar, item rows,
// cross-sell, and checkout guard as the drawer, laid out as a page.
"use client";

import type { FC } from "react";
import { useMemo } from "react";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";
import { calculateCartPricing } from "@/lib/cartCalculations";
import type { PricingSummaryResult } from "@/lib/cartCalculations";
import { CartProgressBar } from "@/components/cart/ProgressBar";
import { EmptyCartPlaceholder } from "@/components/cart/EmptyCartPlaceholder";
import { CartItemsList } from "@/components/cart/CartItemsList";
import { CartFooter } from "@/components/cart/CartFooter";
import { CrossSellSection } from "@/components/cart/CrossSellSection";
import { useCrossSellItems } from "@/hooks/useCrossSellItems";

export const CartPageView: FC = () => {
  const { cart, totalItems, updateQuantity, removeItem, clearCart, addToCart, setCartOpen } = useCart();
  const { products, storeSettings } = useProducts();
  const { showConfirm, showToast } = useFeedback();
  const currency = storeSettings?.currencySymbol || "$";
  const { t } = useTranslation();
  const crossSellItems = useCrossSellItems();

  const pricingSummary: PricingSummaryResult = useMemo(() => {
    return calculateCartPricing({
      cart,
      products,
      cartProgressBarConfig: storeSettings?.cartProgressBarConfig,
      monogramFee: Number(storeSettings?.monogramFee ?? 15),
      mtmPercent: Number(storeSettings?.mtmPercent ?? 25),
    });
  }, [cart, products, storeSettings]);

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-24 pb-16 font-sans">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between items-center mb-6 select-none">
          <h1 className="font-serif text-2xl md:text-3xl text-[var(--text)]">
            {t("cart.title", "Shopping Bag")}
            <span className="ml-3 align-middle bg-[var(--gold)]/15 border border-[var(--gold)]/30 text-[var(--gold)] text-[10px] font-bold font-mono px-2.5 py-1 rounded-full">
              {totalItems} {totalItems === 1 ? t("cart.itemSingular", "Item") : t("cart.itemPlural", "Items")}
            </span>
          </h1>

          {cart.length > 1 && (
            <button
              type="button"
              onClick={() => {
                showConfirm({
                  title: t("cart.clear.title", "Clear Shopping Bag"),
                  message: t("cart.clear.message", "Are you sure you want to remove all items from your shopping bag?"),
                  onConfirm: () => {
                    clearCart();
                    showToast(t("cart.clear.toast", "All items removed from shopping bag."), "info");
                  },
                });
              }}
              className="text-[9px] uppercase font-bold text-red-500/80 hover:text-red-500 hover:underline px-2 py-1 transition-colors cursor-pointer"
            >
              {t("cart.clear.button", "Clear Bag")}
            </button>
          )}
        </div>

        <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-5">
          {cart.length > 0 && <CartProgressBar grossTotal={pricingSummary.originalGrossTotal} />}

          {cart.length === 0 ? (
            <EmptyCartPlaceholder />
          ) : (
            <CartItemsList
              items={cart}
              updateQuantity={updateQuantity}
              removeItem={removeItem}
            />
          )}

          <CrossSellSection items={crossSellItems} addToCart={addToCart} currency={currency} setCartOpen={setCartOpen} />
        </div>

        {cart.length > 0 && (
          <div className="mt-6 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl shadow-sm overflow-hidden">
            <CartFooter pricing={pricingSummary} setCartOpen={setCartOpen} />
          </div>
        )}
      </div>
    </div>
  );
};
