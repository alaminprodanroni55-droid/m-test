// components/BundleBuilder.tsx
"use client";

import React from "react";
import Image from "next/image";
import { Tag, Sparkles, ShoppingBag } from "lucide-react";
import type { Product, Variant } from "@/types/ecommerce";
import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import useBundleBuilder from "@/hooks/useBundleBuilder";
import { useCart } from "@/context/CartContext";
import { useTranslation } from "@/context/LanguageContext";

interface BundleBuilderProps {
  product: Product;
  selectedVariantIndex: number;
  selectedSize: string;
  getDynamicPrice?: (productItem: Product, variantIndex: number, size: string) => number;
  addToCart: (
    product: Product,
    variant: Variant,
    size: string,
    openDrawer?: boolean,
    customPrice?: number | null,
    originalPrice?: number | null,
    promoType?: "bundle" | "lookbook" | "standard"
  ) => void;
  setCartOpen: (open: boolean) => void;
}

export function BundleBuilder({
  product,
  selectedVariantIndex,
  selectedSize,
  addToCart,
  setCartOpen,
}: BundleBuilderProps): React.ReactElement | null {
  const { storeSettings } = useProducts();
  const { showToast } = useFeedback();
  const { addBundleToCart } = useCart();
  const currency = storeSettings?.currencySymbol || "$";

  const { t } = useTranslation();

  const {
    bundleSize,
    setBundleSize,
    bundleConfig,
    bundleDiscountPercent,
    resolvedSlots,
    originalSubtotal,
    discountAmount,
    finalBundlePrice,
    isStockInsufficient,
    safeVariants,
    handleSlotVariantChange,
    handleSlotSpecChange,
    applySmartPopularMix,
    handleAddBundleToCart,
  } = useBundleBuilder(
    product,
    selectedVariantIndex,
    selectedSize,
    addToCart,
    setCartOpen,
    showToast
  );

  // Return null if bundle discount was not configured by the admin for this product
  if (!bundleConfig.enabled) {
    return null;
  }

  const bundleTiers = [
    { label: t("pdpMod.bundle.duo", "Duo ({percent}% Off)").replace("{percent}", String(bundleConfig.duoDiscount)), size: 2 },
    { label: t("pdpMod.bundle.trio", "Trio ({percent}% Off)").replace("{percent}", String(bundleConfig.trioDiscount)), size: 3 },
  ];

  return (
    <div className="border border-[var(--border)] rounded-2xl p-5 bg-[var(--card-bg)]/40 my-6 select-none font-sans text-left shadow-sm">
      {/* Header */}
      <div className="flex justify-between items-center mb-4 pb-2 border-b border-[var(--border)]/50">
        <div className="flex items-center gap-2">
          <Tag size={15} className="text-[var(--gold)]" />
          <h3 className="font-serif text-xs font-bold tracking-wider text-[var(--text)] uppercase">
            {t("pdpMod.bundle.title", "Volume Tiered Bundle Builder")}
          </h3>
        </div>
        <span className="text-[9.5px] text-[var(--gold)] font-bold uppercase tracking-wider bg-[var(--gold)]/10 px-2.5 py-0.5 rounded-full border border-[var(--gold)]/20">
          {t("pdpMod.bundle.saveUpTo", "Save up to {percent}%").replace("{percent}", String(bundleConfig.trioDiscount))}
        </span>
      </div>

      {/* Tier Selector Buttons */}
      <div className="grid grid-cols-2 gap-2.5 mb-4">
        {bundleTiers.map((tier) => (
          <button
            key={tier.size}
            type="button"
            onClick={() => setBundleSize(tier.size)}
            className={`py-2 px-2 text-center rounded-xl border text-[10px] font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              bundleSize === tier.size
                ? "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)] font-black shadow-sm"
                : "border-[var(--border)] text-[var(--text)]/60 hover:border-gray-400 bg-[var(--bg)]/50"
            }`}
          >
            {tier.label}
          </button>
        ))}
      </div>

      {/* Smart In-Stock Popular Mix Preset */}
      {safeVariants.length >= 2 && bundleSize < 3 && (
        <button
          type="button"
          onClick={applySmartPopularMix}
          className="mb-4 w-full py-2 px-3 bg-[var(--gold)]/10 hover:bg-[var(--gold)]/20 text-[var(--gold)] border border-[var(--gold)]/30 rounded-xl text-[8.5px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
        >
          <Sparkles size={11} /> {t("pdpMod.bundle.mixPreset", "1-Click Mix In-Stock Top Sellers ({percent}% Off)").replace("{percent}", String(bundleConfig.trioDiscount))}
        </button>
      )}

      {/* Slot Configuration Rows */}
      <div className="flex flex-col gap-3 mb-4 animate-fadein">
        {resolvedSlots.map((slot, index) => {
          const hasDiscount = slot.oldPrice && slot.oldPrice > slot.price;

          return (
            <div
              key={index}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--bg)]/50 p-3 rounded-2xl border border-[var(--border)]/60 text-left animate-fadein"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-10 h-12 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--card-bg)] shrink-0 shadow-sm">
                  <Image src={slot.variant.image} alt={slot.variant.color} fill sizes="40px" className="object-cover" />
                </div>

                <div className="flex flex-col text-left min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-[var(--gold)] font-mono text-[10px]">
                      {t("pdpMod.bundle.slot", "Slot #{n}:").replace("{n}", String(index + 1))}
                    </span>
                    <span className="text-xs font-bold text-[var(--text)]">
                      {currency}{slot.price.toLocaleString()}
                    </span>
                    {hasDiscount && slot.oldPrice && (
                      <span className="text-[9px] text-[var(--muted)] line-through font-light">
                        {currency}{slot.oldPrice.toLocaleString()}
                      </span>
                    )}
                  </div>

                  <span
                    className={`text-[8px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold w-fit ${
                      slot.stock > 0 ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-500"
                    }`}
                  >
                    {slot.stock > 0 ? t("pdpMod.bundle.stockCount", "Stock: {count}").replace("{count}", String(slot.stock)) : t("pdpMod.bundle.outOfStock", "Out of stock")}
                  </span>
                </div>
              </div>

              {/* Variant and Spec Selectors */}
              <div className="flex gap-2 flex-wrap shrink-0">
                {safeVariants.length > 1 && (
                  <select
                    value={safeVariants.findIndex((v) => v.color === slot.variant.color)}
                    onChange={(e) => handleSlotVariantChange(index, Number(e.target.value))}
                    className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-2.5 py-1.5 text-[9.5px] font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                  >
                    {safeVariants.map((variant, idx) => (
                      <option key={idx} value={idx}>
                        {t("pdpMod.bundle.colorOption", "Color: {color}").replace("{color}", variant.color)}
                      </option>
                    ))}
                  </select>
                )}

                {/* Fully controlled attribute and size dropdowns */}
                {product.attributes && product.attributes.length > 0 ? (
                  product.attributes.map((attr) => {
                    const activeVal = slot.specsLabel.includes(attr.name)
                      ? slot.specsLabel
                          .split(",")
                          .find((p) => p.trim().toLowerCase().startsWith(attr.name.toLowerCase()))
                          ?.split(":")[1]?.trim() || attr.values[0]
                      : attr.values[0];

                    return (
                      <select
                        key={attr.name}
                        value={activeVal}
                        onChange={(e) => handleSlotSpecChange(index, attr.name, e.target.value)}
                        className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-2.5 py-1.5 text-[9.5px] font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                      >
                        {attr.values.map((val) => (
                          <option key={val} value={val}>
                            {t("pdpMod.bundle.attrOption", "{name}: {value}").replace("{name}", attr.name).replace("{value}", val)}
                          </option>
                        ))}
                      </select>
                    );
                  })
                ) : product.sizes && product.sizes.length > 0 ? (
                  <select
                    value={slot.specsLabel.replace(/Size:\s*/i, "").trim() || product.sizes[0]}
                    onChange={(e) => handleSlotSpecChange(index, "Size", e.target.value)}
                    className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-2.5 py-1.5 text-[9.5px] font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                  >
                    {product.sizes.map((size) => (
                      <option key={size} value={size}>
                        {t("pdpMod.bundle.sizeOption", "Size: {size}").replace("{size}", size)}
                      </option>
                    ))}
                  </select>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pricing & Savings Summary */}
      <div className="border-t border-[var(--border)]/50 pt-3 flex flex-col gap-2">
        {bundleDiscountPercent > 0 && (
          <>
            <div className="flex justify-between items-center text-[10px] text-[var(--muted)]">
              <span>{t("pdpMod.bundle.originalSubtotal", "Original Subtotal:")}</span>
              <span className="line-through">{currency}{originalSubtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center text-[10px] text-green-600 font-bold">
              <span>{t("pdpMod.bundle.volumeDiscount", "Volume Discount ({percent}%):").replace("{percent}", String(bundleDiscountPercent))}</span>
              <span>-{currency}{discountAmount.toLocaleString()}</span>
            </div>
          </>
        )}

        <div className="flex justify-between items-baseline">
          <span className="text-[10px] uppercase tracking-wider text-[var(--muted)] font-semibold">
            {t("pdpMod.bundle.bundleTotal", "Bundle Total:")}
          </span>
          <span className="text-lg font-bold text-[var(--gold)] font-serif">
            {currency}{finalBundlePrice.toLocaleString()}
          </span>
        </div>

        {bundleSize === 3 ? (
          <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-2 text-center text-[9px] text-green-600 font-bold uppercase tracking-wider">
            {t("pdpMod.bundle.maxDiscount", "🎉 Maximum {percent}% Volume Discount Applied! Save {currency}{amount}!").replace("{percent}", String(bundleConfig.trioDiscount)).replace("{currency}", currency).replace("{amount}", discountAmount.toLocaleString())}
          </div>
        ) : (
          <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-2 text-center text-[9px] text-green-600 font-bold uppercase tracking-wider">
            {t("pdpMod.bundle.duoDiscount", "🎉 {percent}% Volume Discount Applied! Save {currency}{amount} (Select Trio for {trioPercent}% off!)").replace("{percent}", String(bundleConfig.duoDiscount)).replace("{currency}", currency).replace("{amount}", discountAmount.toLocaleString()).replace("{trioPercent}", String(bundleConfig.trioDiscount))}
          </div>
        )}
      </div>

      {/* Action Button */}
      <button
        type="button"
        onClick={() => handleAddBundleToCart(addBundleToCart)}
        disabled={isStockInsufficient}
        className="w-full py-3.5 bg-[var(--gold)] text-black hover:bg-black hover:text-[var(--gold)] font-sans text-[10px] font-bold tracking-widest uppercase rounded-xl mt-4 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)] flex items-center justify-center gap-1.5"
      >
        <ShoppingBag size={13} />
        {isStockInsufficient
          ? t("pdpMod.bundle.insufficient", "Insufficient Stock for Selected Combinations")
          : t("pdpMod.bundle.addBundle", "Add Bundle to Bag ({count} Items) • {currency}{price}").replace("{count}", String(bundleSize)).replace("{currency}", currency).replace("{price}", finalBundlePrice.toLocaleString())}
      </button>
    </div>
  );
}

export default BundleBuilder;
