// components/cart/EmptyCartPlaceholder.tsx
//
// Empty cart state with quick navigation links.

"use client";

import type { FC } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useTranslation } from "@/context/LanguageContext";


// ─── Empty Cart Placeholder ──────────────────────────────────────────
// Shown when the cart is empty, with quick navigation links to shop pages.
export const EmptyCartPlaceholder: FC = () => {
  const { setCartOpen } = useCart();
  const { t } = useTranslation();

  return (
    <div className="text-center my-auto py-8 px-4 flex flex-col items-center justify-center font-sans select-none animate-fadein text-left">
      <div className="relative w-16 h-16 rounded-3xl bg-[var(--gold)]/10 border border-[var(--gold)]/30 flex items-center justify-center text-[var(--gold)] mb-4 shadow-sm">
        <ShoppingBag size={28} className="animate-pulse" />
        <span className="absolute -top-1 -right-1 w-3 h-3 bg-[var(--gold)] rounded-full animate-ping" />
      </div>

      <h4 className="font-serif text-base md:text-lg font-semibold text-[var(--text)] tracking-wide">
        {t("cart.empty.title", "Your Shopping Bag is Empty")}
      </h4>

      <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed max-w-xs mt-1.5 mb-6 text-center">
        {t("cart.empty.subtitle", "Explore our limited private drops, bespoke tailoring, and handcrafted luxury essentials.")}
      </p>

      <Link
        href="/shop"
        onClick={() => setCartOpen(false)}
        className="px-6 py-3 bg-[var(--gold)] text-black hover:bg-white text-[9.5px] font-bold uppercase tracking-widest rounded-xl transition-all duration-300 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)] mb-5 cursor-pointer block text-center"
      >
        {t("cart.empty.cta", "Start Shopping ➔")}
      </Link>

      <div className="flex items-center justify-center gap-1.5 flex-wrap pt-2 border-t border-[var(--border)]/40 w-full max-w-xs">
        <span className="text-[8px] uppercase tracking-widest text-[var(--muted)] font-bold block w-full mb-1 text-center">
          {t("cart.empty.shortcuts", "Quick Shortcuts:")}
        </span>
        {[
          { label: t("cart.chips.trending", "Trending"), href: "/shop?sort=rating" },
          { label: t("cart.chips.newDrops", "New Drops"), href: "/shop?sort=newest" },
          { label: t("cart.chips.bestsellers", "Bestsellers"), href: "/shop" },
        ].map((chip) => (
          <Link
            key={chip.label}
            href={chip.href}
            onClick={() => setCartOpen(false)}
            className="px-2.5 py-1 rounded-lg border border-[var(--border)] hover:border-[var(--gold)] text-[8px] uppercase font-bold text-[var(--text)]/70 hover:text-[var(--gold)] bg-[var(--bg)] transition-colors"
          >
            {chip.label}
          </Link>
        ))}
      </div>
    </div>
  );
};
