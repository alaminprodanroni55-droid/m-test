// components/header/MiniCartPopover.tsx
// Cart trigger button with item-count pulse badge and the desktop
// hover mini-cart preview popover.

"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo } from "react";
import { ShoppingBag, Sparkles } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";
import { calculateCartPricing, hasCartStockIssues } from "@/lib/cartCalculations";

interface MiniCartPopoverProps {
  pulseBag: boolean;
  currency: string;
}

export default function MiniCartPopover({ pulseBag, currency }: MiniCartPopoverProps) {
  const { t } = useTranslation();
  const { cart, totalItems, setCartOpen } = useCart();
  const { products, storeSettings } = useProducts();
  const { showToast } = useFeedback();

  // Same pricing pipeline as the drawer footer, so the popover never shows a
  // subtotal that disagrees with the drawer (tier-2 milestone included).
  const pricing = useMemo(
    () =>
      calculateCartPricing({
        cart,
        products,
        cartProgressBarConfig: storeSettings?.cartProgressBarConfig,
        monogramFee: Number(storeSettings?.monogramFee ?? 15),
        mtmPercent: Number(storeSettings?.mtmPercent ?? 25),
      }),
    [cart, products, storeSettings]
  );

  // Shared checkout guard — mirrors CartFooter so out-of-stock or removed
  // catalog items can't slip into checkout from the header.
  const checkoutBlocked = hasCartStockIssues(cart, products);

  return (
    <>
          {/* Cart trigger with mini-cart preview popover */}
          <div className="relative group/cart hidden md:inline-flex items-center">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={t("header.shopping_bag", "Shopping Bag")}
              className="relative p-1.5 hover:text-[var(--gold)] transition-colors shrink-0 cursor-pointer focus:outline-none"
              title={t("header.shopping_bag", "Shopping Bag")}
            >
              <ShoppingBag size={18} strokeWidth={2} />
              {totalItems > 0 && (
                <span
                  className={`absolute -top-1 -right-1 bg-[var(--gold)] text-black text-[8.5px] font-bold w-4 h-4 rounded-full flex items-center justify-center transition-all duration-300 ${
                    pulseBag ? "scale-125 ring-2 ring-[var(--gold)] shadow-lg" : "scale-100"
                  }`}
                >
                  {totalItems}
                </span>
              )}
            </button>

            {/* Desktop hover mini-cart popover. `invisible` while closed keeps
                its links out of the tab order — pointer-events alone doesn't. */}
            {cart.length > 0 && (
              <div className="invisible absolute top-full right-0 mt-2 w-72 bg-[var(--card-bg)] text-[var(--text)] border border-[var(--border)] rounded-2xl shadow-2xl p-4 z-50 opacity-0 pointer-events-none group-hover/cart:visible group-hover/cart:opacity-100 group-hover/cart:pointer-events-auto group-focus-within/cart:visible group-focus-within/cart:opacity-100 group-focus-within/cart:pointer-events-auto transition-all duration-300 transform translate-y-2 group-hover/cart:translate-y-0 group-focus-within/cart:translate-y-0 text-left space-y-3 font-sans">
                <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-2">
                  <span className="text-[8.5px] uppercase tracking-widest text-[var(--gold)] font-bold flex items-center gap-1">
                    <Sparkles size={10} className="animate-pulse" /> {t("header.bag_preview", "Shopping Bag Preview")}
                  </span>
                  <span className="text-[9px] font-mono text-[var(--muted)] font-semibold">
                    {totalItems} {totalItems === 1 ? t("header.item", "Item") : t("header.items", "Items")}
                  </span>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto no-scrollbar pr-1">
                  {cart.slice(0, 3).map((it) => (
                    <div key={it.cartItemId} className="flex items-center gap-2.5 p-1.5 rounded-xl bg-[var(--bg)]/40 border border-[var(--border)]/30">
                      <div className="relative w-8 h-10 rounded-lg overflow-hidden border border-[var(--border)] bg-black shrink-0">
                        <Image src={it.image} alt={it.name} fill sizes="32px" className="object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h6 className="text-[10px] font-serif font-bold text-[var(--text)] truncate">{it.name}</h6>
                        <span className="text-[8px] text-[var(--muted)] font-mono block truncate">
                          {t("header.qty_color", "Qty: {qty} • {color}").replace("{qty}", String(it.quantity)).replace("{color}", it.color || "")}
                        </span>
                      </div>
                      <span className="font-serif text-[10.5px] font-bold text-[var(--gold)] shrink-0 font-mono">
                        {currency}{(it.price * it.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-[var(--border)]/40 space-y-2">
                  <div className="flex justify-between items-baseline text-xs">
                    <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-semibold">{t("header.subtotal", "Subtotal:")}</span>
                    <span className="font-serif font-bold text-sm text-[var(--text)]">
                      {currency}{pricing.finalSubtotalAfterOffers.toLocaleString()}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCartOpen(true)}
                      className="w-full py-2 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--text)] hover:text-black border border-[var(--border)] text-[8.5px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer text-center"
                    >
                      {t("header.view_bag", "View Bag")}
                    </button>

                    {checkoutBlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          showToast(t("cart.outOfStockToast", "Please remove or update out-of-stock items before checkout."), "error");
                          setCartOpen(true);
                        }}
                        className="w-full py-2 bg-stone-800 text-stone-500 border border-stone-700 text-[8.5px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-not-allowed opacity-70 text-center"
                      >
                        {t("cart.checkoutBlocked", "Checkout Blocked (Out of Stock)")}
                      </button>
                    ) : (
                      <Link
                        href="/checkout"
                        onClick={() => setCartOpen(false)}
                        className="w-full py-2 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] text-[8.5px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer text-center flex items-center justify-center gap-1 shadow-sm"
                      >
                        {t("header.checkout", "Checkout ➔")}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
    </>
  );
}
