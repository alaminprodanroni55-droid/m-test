// components/cart/CrossSellSection.tsx
//
// Frequently-bought-together recommendations with quick-add rows.

"use client";

import type { FC } from "react";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import type { Product, Variant } from "@/types/ecommerce";


// ─── Cross-Sell Item Row ─────────────────────────────────────────────
// Displays a recommended product with a quick-add button.
interface CrossSellRowProps {
  item: Product;
  addToCart: (
    product: Product,
    variant: Variant,
    size: string,
    openDrawer?: boolean,
    customPrice?: number | null,
    originalPrice?: number | null
  ) => boolean;
  currency: string;
  setCartOpen: (open: boolean) => void;
}

const CrossSellItemRow: FC<CrossSellRowProps> = ({
  item,
  addToCart,
  currency,
  setCartOpen,
}) => {
  const { t } = useTranslation();
  const [isAdded, setIsAdded] = useState(false);
  const firstVariant = item.variants?.[0] || { color: "Default", image: item.image };
  const defaultSize = item.sizes && item.sizes.length > 0 ? item.sizes[0] : "Standard";

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    // Only flash the success badge when the add actually passed stock
    // validation — addToCart already toasts the reason on rejection.
    if (addToCart(item, firstVariant, defaultSize, false)) {
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 2000);
    }
  };

  return (
    <div className="p-2.5 bg-[var(--bg)]/40 border border-[var(--border)]/60 hover:border-[var(--gold)]/40 rounded-2xl flex items-center justify-between gap-3 transition-all duration-300 shadow-sm">
      <div className="flex items-center gap-2.5 min-w-0">
        <Link
          href={`/product/${item.id}`}
          onClick={() => setCartOpen(false)}
          className="relative w-10 h-12 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--card-bg)] shrink-0 shadow-inner block hover:border-[var(--gold)] transition-colors"
        >
          <Image
            src={item.image}
            alt={item.title}
            fill
            sizes="40px"
            className="object-cover"
          />
        </Link>

        <div className="text-left min-w-0">
          <Link
            href={`/product/${item.id}`}
            onClick={() => setCartOpen(false)}
            className="font-serif text-[11px] text-[var(--text)] font-semibold hover:text-[var(--gold)] transition-colors truncate block max-w-[110px] sm:max-w-[140px]"
          >
            {item.title}
          </Link>
          <span className="text-[10px] font-bold text-[var(--gold)] font-serif block mt-0.5">
            {currency}{item.price.toLocaleString()}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={handleQuickAdd}
        className={`px-3 py-1.5 rounded-xl text-[8.5px] font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer whitespace-nowrap active:scale-95 flex items-center gap-1 shadow-sm ${
          isAdded
            ? "bg-green-500 text-white border border-green-500 font-black scale-105"
            : "bg-transparent border border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black"
        }`}
      >
        {isAdded ? t("cart.crossSell.added", "✓ Added") : t("cart.crossSell.quickAdd", "+ Quick Add")}
      </button>
    </div>
  );
};

type AddToCartFn = (
  product: Product,
  variant: Variant,
  size: string,
  openDrawer?: boolean,
  customPrice?: number | null,
  originalPrice?: number | null
) => boolean;

interface CrossSellSectionProps {
  items: Product[];
  addToCart: AddToCartFn;
  currency: string;
  setCartOpen: (open: boolean) => void;
}

export const CrossSellSection: FC<CrossSellSectionProps> = ({ items, addToCart, currency, setCartOpen }) => {
  const { t } = useTranslation();

    if (items.length === 0) return null;

  return (
    <div className="mt-4 border-t border-[var(--border)]/40 pt-4 animate-fadein text-left select-none">
      <div className="flex justify-between items-baseline mb-3">
        <span className="text-[9px] tracking-[0.2em] text-[var(--gold)] uppercase font-bold flex items-center gap-1.5">
          <Sparkles size={11} className="animate-pulse text-[var(--gold)]" /> {t("cart.crossSell.title", "Recommended Add-ons")}
        </span>
        <span className="text-[7.5px] text-[var(--muted)] uppercase tracking-widest font-semibold font-mono">
          {t("cart.crossSell.subtitle", "Curated For You")}
        </span>
      </div>

      <div className="flex flex-col gap-2.5">
        {items.map((item) => (
          <CrossSellItemRow
            key={item.id}
            item={item}
            addToCart={addToCart}
            currency={currency}
            setCartOpen={setCartOpen}
          />
        ))}
      </div>
    </div>
  );
};
