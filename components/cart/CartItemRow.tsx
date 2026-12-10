// components/cart/CartItemRow.tsx
//
// Single cart item row: variant image, savings badge, quantity control and removal.

"use client";

import type { FC } from "react";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import { findMatchingSKU } from "@/lib/cartCalculations";
import type { CartItem } from "@/types/ecommerce";
import { QuantityControl } from "@/components/cart/QuantityControl";


// ─── Individual Cart Item Row ────────────────────────────────────────
// Displays product details, quantity controls, and remove button.
// Supports a smooth exit animation when removed.
interface CartItemRowProps {
  item: CartItem;
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeItem: (cartItemId: string) => void;
}

export const CartItemRow: FC<CartItemRowProps> = ({
  item,
  updateQuantity,
  removeItem,
}) => {
  const { setCartOpen, updateCartItemVariant } = useCart();
  const { products, storeSettings } = useProducts();
  const currency = storeSettings?.currencySymbol || "$";
  const { t } = useTranslation();

  // Resolve matching product entity from catalog to inspect available variants and sizes
  const matchedProduct = products.find((p) => p.id === item.id);

  // Honest stock resolution for a color+size pair: null means unknown, which
  // must never be treated as a fabricated allowance or as zero.
  const resolveStockFor = (color: string | undefined, size: string): number | null => {
    if (!matchedProduct) return null;
    if (matchedProduct.skus && Array.isArray(matchedProduct.skus) && matchedProduct.skus.length > 0) {
      const matchedSku = findMatchingSKU(matchedProduct.skus, color || "default", size);
      return matchedSku && typeof matchedSku.stock === "number" ? matchedSku.stock : null;
    }
    const v = matchedProduct.variants?.find(
      (x) => (x.color || "").toLowerCase() === (color || "").toLowerCase()
    );
    return v && typeof v.stock === "number" ? v.stock : null;
  };

  const hasDiscount = item.originalPrice && item.originalPrice > item.price;
  const isCustomized =
    item.size.includes("Bespoke") ||
    item.size.includes("Monogram") ||
    item.size.includes("Gift Wrapped");
  const [isExiting, setIsExiting] = useState(false);

  // Decrement single unit if multiple units exist to prevent accidentally wiping the cart
  // Progressively decrements 1 unit so bundle discounts step down gracefully (3 -> 2 -> 1 -> 0)
  const handleRemove = () => {
    if (item.quantity > 1) {
      updateQuantity(item.cartItemId, -1);
    } else {
      setIsExiting(true);
      setTimeout(() => {
        removeItem(item.cartItemId);
      }, 250);
    }
  };

  const handleQuantityChange = (delta: number) => {
    if (item.quantity === 1 && delta === -1) {
      setIsExiting(true);
      setTimeout(() => {
        updateQuantity(item.cartItemId, -1);
      }, 300);
    } else {
      updateQuantity(item.cartItemId, delta);
    }
  };

  return (
    <div
      className={`flex gap-3.5 border-b border-[var(--border)]/60 pb-4 transition-all duration-300 ease-in-out transform origin-left ${
        isExiting
          ? "opacity-0 -translate-x-12 max-h-0 !pb-0 !mb-0 border-none overflow-hidden scale-95"
          : "opacity-100 translate-x-0 max-h-[240px]"
      }`}
    >
      <Link
        href={`/product/${item.id}`}
        onClick={() => setCartOpen(false)}
        className="relative w-16 h-20 flex-shrink-0 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] shadow-sm hover:border-[var(--gold)]/60 transition-colors"
      >
        <Image
          src={item.image}
          alt={item.name}
          fill
          sizes="64px"
          className="object-cover"
        />
      </Link>

      <div className="flex-1 flex flex-col justify-between text-left min-w-0">
        <div>
          <Link
            href={`/product/${item.id}`}
            onClick={() => setCartOpen(false)}
            className="block group/title text-left"
          >
            <h4 className="font-serif text-xs md:text-sm font-semibold text-[var(--text)] leading-snug group-hover/title:text-[var(--gold)] transition-colors truncate">
              {item.name}
            </h4>
          </Link>

          {/* Interactive In-Cart Variant & Size Selectors */}
          {!isCustomized && matchedProduct && (matchedProduct.variants?.length > 1 || (matchedProduct.sizes && matchedProduct.sizes.length > 0)) ? (
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              {/* Color Switcher Dropdown */}
              {matchedProduct.variants && matchedProduct.variants.length > 1 && (
                <select
                  value={item.color}
                  onChange={(e) => updateCartItemVariant(item.cartItemId, e.target.value, item.size)}
                  className="bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--gold)] rounded-lg px-2 py-0.5 text-[8.5px] font-mono font-bold uppercase text-[var(--gold)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                >
                  {matchedProduct.variants.map((v, vIdx) => {
                    // Resolve actual variant stock considering SKU matrix
                    let variantStock = resolveStockFor(v.color, item.size);
                    if (variantStock === null && matchedProduct.skus && Array.isArray(matchedProduct.skus) && matchedProduct.skus.length > 0) {
                      const skusForColor = matchedProduct.skus.filter(
                        (s) => (s.color || "default").trim().toLowerCase() === (v.color || "").trim().toLowerCase()
                      );
                      const numericStocks = skusForColor
                        .map((s) => s.stock)
                        .filter((n): n is number => typeof n === "number");
                      if (numericStocks.length > 0) {
                        variantStock = numericStocks.reduce((sum, s) => sum + s, 0);
                      }
                    }

                    const isOutOfStock = variantStock !== null && variantStock <= 0;

                    return (
                      <option 
                        key={vIdx} 
                        value={v.color} 
                        disabled={isOutOfStock}
                        className={isOutOfStock ? "text-red-500 bg-stone-900" : "bg-[var(--card-bg)] text-[var(--text)]"}
                      >
                        {v.color} {isOutOfStock ? t("cart.soldOut", "(Sold Out)") : ""}
                      </option>
                    );
                  })}
                </select>
              )}

              {/* Size Switcher Dropdown */}
              {matchedProduct.sizes && matchedProduct.sizes.length > 0 && (
                <select
                  value={item.size.split("(")[0].trim()}
                  onChange={(e) => updateCartItemVariant(item.cartItemId, item.color, e.target.value)}
                  className="bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--gold)] rounded-lg px-2 py-0.5 text-[8.5px] font-mono font-bold uppercase text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                >
                  {matchedProduct.sizes.map((sz, szIdx) => {
                    const sizeStock = resolveStockFor(item.color, sz);
                    const isSizeOutOfStock = sizeStock !== null && sizeStock <= 0;

                    return (
                      <option
                        key={szIdx}
                        value={sz}
                        disabled={isSizeOutOfStock}
                        className={isSizeOutOfStock ? "text-red-500 bg-stone-900" : "bg-[var(--card-bg)] text-[var(--text)]"}
                      >
                        Size: {sz} {isSizeOutOfStock ? t("cart.soldOut", "(Sold Out)") : ""}
                      </option>
                    );
                  })}
                </select>
              )}
            </div>
          ) : (
            /* Static Presentation for Bespoke or Single-Variant Items */
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span className="text-[9.5px] text-[var(--gold)] font-bold uppercase tracking-wider font-mono">
                {item.color}
                {item.size && item.size.trim() && item.size.trim() !== "Standard" && item.size.trim() !== "M"
                  ? ` · ${item.size.split("(")[0].trim()}`
                  : ""}
              </span>
              {isCustomized && (
                <span className="text-[7.5px] bg-[var(--gold)]/10 text-[var(--gold)] border border-[var(--gold)]/30 px-1.5 py-0.2 rounded font-bold uppercase tracking-wider">
                  {t("cart.bespokeCustom", "✨ Bespoke Custom")}
                </span>
              )}
            </div>
          )}

          {/* Display original catalog price so line items tally with Gross Subtotal */}
          <div className="flex items-baseline gap-2 mt-1 select-none flex-wrap">
            <span className="text-xs text-[var(--text)] font-bold font-serif">
              {currency}{((item.originalPrice || item.price) * item.quantity).toLocaleString()}
            </span>

            {hasDiscount && item.originalPrice && (
              <>
                <span className="text-[9.5px] text-green-600 font-mono font-bold">
                  {t("cart.netBadge", "({amount} net)").replace("{amount}", `${currency}${(item.price * item.quantity).toLocaleString()}`)}
                </span>
                <span className="text-[8px] text-green-600 bg-green-500/10 px-1.5 py-0.2 rounded font-bold uppercase tracking-wider border border-green-500/20">
                  {t("cart.savePercent", "Save {percent}%").replace("{percent}", String(Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)))}
                </span>
              </>
            )}

            {item.quantity > 1 && !hasDiscount && (
              <span className="text-[9px] text-[var(--muted)] font-mono">
                {t("cart.eachPrice", "({amount} each)").replace("{amount}", `${currency}${item.price.toLocaleString()}`)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between mt-2.5 pt-1">
          <QuantityControl
            quantity={item.quantity}
            onQuantityChange={handleQuantityChange}
          />

          <button
            onClick={handleRemove}
            className="text-[var(--muted)] hover:text-red-500 transition-colors cursor-pointer p-1 active:scale-90"
            aria-label={t("cart.removeAria", "Remove {name} from cart").replace("{name}", item.name)}
            type="button"
            title={t("cart.removeTitle", "Remove item")}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
};
