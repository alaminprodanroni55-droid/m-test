// components/CartDrawer.tsx
// This client component renders a slide-out shopping cart drawer with
// comprehensive features including item management (quantity update, removal),
// gamified progress bar with tiered rewards (free shipping, percentage discounts,
// free gift), cross-sell recommendations (Frequently Bought Together), and
// a secure checkout footer. The drawer is keyboard accessible with focus trapping
// and includes haptic feedback for mobile interactions. It also displays
// bundle and styling savings, and a responsive empty state with quick navigation.


"use client";

import type { FC } from "react";
import { useMemo, useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";
import type { Product } from "@/types/ecommerce";
import type { PricingSummaryResult } from "@/lib/cartCalculations";
import { calculateCartPricing } from "@/lib/cartCalculations";
import { CartProgressBar } from "@/components/cart/ProgressBar";
import { EmptyCartPlaceholder } from "@/components/cart/EmptyCartPlaceholder";
import { CartItemsList } from "@/components/cart/CartItemsList";
import { CartFooter } from "@/components/cart/CartFooter";
import { CrossSellSection } from "@/components/cart/CrossSellSection";

export const CartDrawer: FC = () => {
  const { cart, cartOpen, setCartOpen, totalItems, updateQuantity, removeItem, addToCart } = useCart();
  const { products, storeSettings } = useProducts();
  const { showConfirm, showToast } = useFeedback();
  const currency = storeSettings?.currencySymbol || "$";
  const { t } = useTranslation();

  // Accessibility focus trap reference for drawer
  const drawerRef = useRef<HTMLDivElement | null>(null);

  // Compute all cart pricing details with dynamic Monogram & MTM settings
  const pricingSummary: PricingSummaryResult = useMemo(() => {
    return calculateCartPricing({
      cart,
      products,
      cartProgressBarConfig: storeSettings?.cartProgressBarConfig,
      monogramFee: Number(storeSettings?.monogramFee ?? 15),
      mtmPercent: Number(storeSettings?.mtmPercent ?? 25),
    });
  }, [cart, products, storeSettings]);

  // Keyboard accessibility: trap focus inside the drawer and close on Escape.
  useEffect(() => {
    if (!cartOpen) return;

    document.body.style.overflow = "hidden";

    const drawer = drawerRef.current;
    if (!drawer) return;

    const focusableSelectors = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const getFocusableElements = () => Array.from(drawer.querySelectorAll(focusableSelectors)) as HTMLElement[];

    const elements = getFocusableElements();
    if (elements.length > 0) {
      elements[0].focus({ preventScroll: true });
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCartOpen(false);
        return;
      }
      if (e.key !== "Tab") return;

      const currentElements = getFocusableElements();
      if (currentElements.length === 0) return;

      const firstEl = currentElements[0];
      const lastEl = currentElements[currentElements.length - 1];
      const activeEl = document.activeElement as HTMLElement;

      if (e.shiftKey && activeEl === firstEl) {
        lastEl.focus();
        e.preventDefault();
      } else if (!e.shiftKey && activeEl === lastEl) {
        firstEl.focus();
        e.preventDefault();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [cartOpen, setCartOpen]);

  // Resolve cross-sell recommendations based on Frequently Bought Together (FBT) configs.
  const crossSellItems = useMemo(() => {
    if (!products || products.length === 0) return [];
    const cartProductIds = new Set(cart.map((item) => item.id));

    let adminRecommendedIds: number[] = [];
    cart.forEach((cartItem) => {
      const matchedProd = products.find((p) => p.id === cartItem.id);
      if (matchedProd && matchedProd.fbtConfig) {
        try {
          const config = typeof matchedProd.fbtConfig === "string"
            ? JSON.parse(matchedProd.fbtConfig)
            : matchedProd.fbtConfig;
          if (config && Array.isArray(config.productIds)) {
            adminRecommendedIds.push(...config.productIds);
          }
        } catch (error) {
          console.warn("[CartDrawer] Failed to parse product fbtConfig:", error);
        }
      }
    });

    adminRecommendedIds = Array.from(new Set(adminRecommendedIds)).filter((id) => !cartProductIds.has(id));
    const adminRecommendedProducts = adminRecommendedIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => p !== undefined);

    if (adminRecommendedProducts.length > 0) {
      return adminRecommendedProducts.slice(0, 3);
    }

    // Fallback: suggest the three lowest-priced products not already in the cart.
    const candidates = products.filter((p) => !cartProductIds.has(p.id));
    candidates.sort((a, b) => a.price - b.price);
    return candidates.slice(0, 3);
  }, [products, cart]);

  // If the drawer is closed, render nothing.
  if (!cartOpen) return null;

  return (
    <>
      {/* Backdrop overlay */}
      <div
        onClick={() => setCartOpen(false)}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-fadein z-[200]"
        role="presentation"
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div
        ref={drawerRef}
        data-lenis-prevent="true"
        className="fixed top-0 right-0 w-full max-w-md h-full bg-[var(--card-bg)] shadow-2xl flex flex-col justify-between border-l border-[var(--border)] animate-slidein z-[250] font-sans"
        role="dialog"
        aria-label={t("cart.drawerAria", "Shopping cart")}
        aria-modal="true"
      >
        {/* Drawer header: title, item count, clear cart, and close button */}
        <div className="p-4 sm:p-5 border-b border-[var(--border)] flex justify-between items-center bg-[var(--bg)]/30 select-none">
          <div className="flex items-center gap-2 text-left">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-base sm:text-lg font-medium text-[var(--text)]">
                  {t("cart.title", "Shopping Bag")}
                </h3>
                <span className="bg-[var(--gold)]/15 border border-[var(--gold)]/30 text-[var(--gold)] text-[9px] font-bold font-mono px-2 py-0.5 rounded-full">
                  {totalItems} {totalItems === 1 ? t("cart.itemSingular", "Item") : t("cart.itemPlural", "Items")}
                </span>
              </div>
              <span className="text-[7.5px] sm:text-[8px] uppercase tracking-widest text-green-600 font-bold flex items-center gap-1 mt-0.5">
                {t("cart.encryptedSession", "🔐 256-Bit Encrypted Session")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {cart.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  showConfirm({
                    title: t("cart.clear.title", "Clear Shopping Bag"),
                    message: t("cart.clear.message", "Are you sure you want to remove all items from your shopping bag?"),
                    onConfirm: () => {
                      cart.forEach((item) => removeItem(item.cartItemId));
                      showToast(t("cart.clear.toast", "All items removed from shopping bag."), "info");
                    },
                  });
                }}
                className="text-[8.5px] uppercase font-bold text-red-500/80 hover:text-red-500 hover:underline px-2 py-1 transition-colors cursor-pointer"
              >
                {t("cart.clear.button", "Clear Bag")}
              </button>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(false)}
              className="text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--bg)] w-8 h-8 rounded-full border border-[var(--border)] flex items-center justify-center cursor-pointer transition-all active:scale-90"
              aria-label={t("cart.closeAria", "Close shopping cart")}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Scrollable content area */}
        <div className="p-5 sm:p-6 flex-1 overflow-y-auto flex flex-col gap-5 no-scrollbar text-left">
          {cart.length > 0 && <CartProgressBar grossTotal={pricingSummary.originalGrossTotal} />}

          {cart.length === 0 ? (
            <div className="flex flex-col gap-6 flex-1 justify-between">
              <EmptyCartPlaceholder />
              {<CrossSellSection items={crossSellItems} addToCart={addToCart} currency={currency} setCartOpen={setCartOpen} />}
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <CartItemsList
                items={cart}
                updateQuantity={updateQuantity}
                removeItem={removeItem}
              />
              {<CrossSellSection items={crossSellItems} addToCart={addToCart} currency={currency} setCartOpen={setCartOpen} />}
            </div>
          )}
        </div>

        {/* Footer with pricing summary and checkout button */}
        {cart.length > 0 && (
          <CartFooter pricing={pricingSummary} setCartOpen={setCartOpen} />
        )}
      </div>
    </>
  );
};
