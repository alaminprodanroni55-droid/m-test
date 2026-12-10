"use client";

// Monogram preview modal — opens when the input is focused so the
// customer can see the stamp enlarged.
import { createPortal } from "react-dom";
import { useTranslation } from "@/context/LanguageContext";
import { getDynamicFontSizeZoom, getDynamicMonogramStyle, getFoilStyle, getFontStyle } from "@/lib/productPresentation";
import type { Dispatch, SetStateAction } from "react";
import type { Product } from "@/types/ecommerce";
import type { SelectionModel } from "@/hooks/product/useProductSelection";
import type { PricingModel } from "@/hooks/product/useProductPricing";
import SmartImage from "@/components/ui/SmartImage";

interface PdpMonogramPreviewProps {
  product: Product;
  sel: SelectionModel;
  pricing: PricingModel;
  isMonogramFocused: boolean;
  setIsMonogramFocused: Dispatch<SetStateAction<boolean>>;
}

export function PdpMonogramPreview({ product, sel, pricing, isMonogramFocused, setIsMonogramFocused }: PdpMonogramPreviewProps) {
  const { t } = useTranslation();
  const { monogramText, setMonogramText, monogramFont, monogramFoil } = sel;
  const { activeVariant } = pricing;

  if (!isMonogramFocused || typeof document === "undefined") return null;

  return createPortal(
        <div 
          onClick={() => setIsMonogramFocused(false)} 
          className="fixed inset-0 bg-black/85 backdrop-blur-md z-[99999] flex items-center justify-center p-4 animate-fadein select-none"
        >
          <div 
            onClick={(e) => e.stopPropagation()} 
            className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 w-full max-w-sm text-center relative shadow-2xl space-y-4"
          >
            <button 
              type="button"
              onClick={() => setIsMonogramFocused(false)} 
              className="absolute top-4 right-4 text-[var(--muted)] hover:text-[var(--text)] w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors"
            >
              ✕
            </button>
            
            <div>
              <span className="text-[8px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold block mb-1">
                {t("pdp.monogramPreviewTag", "Live Preview")}
              </span>
              <h4 className="font-serif text-sm text-[var(--text)] font-normal">
                {t("pdp.monogramPreviewTitle", "Atelier Gold Stamping")}
              </h4>
            </div>

            <div className="relative aspect-square w-full rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] flex items-center justify-center">
              <SmartImage
                src={activeVariant.image}
                alt={t("pdp.monogramPreviewAlt", "Zoomed leather area")}
                sizes="(max-width: 640px) 100vw, 384px"
                className="object-cover scale-[1.75]"
                style={{
                  transformOrigin: product.monogramX !== undefined && product.monogramY !== undefined
                    ? `${product.monogramX}% ${product.monogramY}%` 
                    : (product.category === "Sneakers" ? "52% 76%" : "50% 50%")
                }}
              />
              
              <div 
                style={getDynamicMonogramStyle(product)}
                className="absolute font-serif font-bold text-center"
              >
                <span
                  style={{
                    ...getFoilStyle(monogramFoil),
                    ...getFontStyle(monogramFont),
                    display: "block",
                    whiteSpace: "nowrap",
                    fontSize: getDynamicFontSizeZoom(monogramText),
                  }}
                >
                  {monogramFont === "script" ? (monogramText || t("pdp.initialsFallback", "Initials")) : (monogramText || t("pdp.initialsFallback", "Initials")).toUpperCase()}
                </span>
              </div>
            </div>

            <input
              type="text"
              maxLength={12}
              value={monogramText}
              autoFocus
              onChange={(e) => setMonogramText(e.target.value)}
              placeholder={t("pdp.initialsPlaceholder", "TYPE INITIALS HERE...")}
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-center text-xs font-semibold focus:outline-none focus:border-[var(--gold)] tracking-widest text-[var(--text)]"
              style={{ ...getFontStyle(monogramFont) }}
            />
          </div>
        </div>,
    document.body
  );
}
