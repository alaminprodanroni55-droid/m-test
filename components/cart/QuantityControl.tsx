// components/cart/QuantityControl.tsx
//
// Quantity stepper used by cart item rows.

"use client";

import type { FC } from "react";
import { Minus, Plus } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";


// ─── Quantity Control ──────────────────────────────────────────────────
// Simple increment/decrement controls for adjusting item quantity.
interface QuantityControlProps {
  quantity: number;
  onQuantityChange: (delta: number) => void;
}

export const QuantityControl: FC<QuantityControlProps> = ({
  quantity,
  onQuantityChange,
}) => {
  const { t } = useTranslation();

  return (
  <div className="flex items-center border border-[var(--border)] rounded-xl bg-[var(--bg)]/50 overflow-hidden">
    <button
      onClick={() => onQuantityChange(-1)}
      className="px-2.5 py-1 text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--card-bg)] transition-colors cursor-pointer"
      aria-label={t("cart.decreaseAria", "Decrease quantity")}
      type="button"
    >
      <Minus size={10} />
    </button>
    <span className="text-xs px-2 text-[var(--text)] font-mono font-bold select-none">{quantity}</span>
    <button
      onClick={() => onQuantityChange(1)}
      className="px-2.5 py-1 text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--card-bg)] transition-colors cursor-pointer"
      aria-label={t("cart.increaseAria", "Increase quantity")}
      type="button"
    >
      <Plus size={10} />
    </button>
  </div>
  );
};
