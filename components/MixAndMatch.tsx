// components/MixAndMatch.tsx
// This client component provides a curated outfit builder that allows customers
// to select complementary products from a "Complete the Look" set. It supports
// dynamic variant, size, and attribute selection for each product in the bundle,
// and applies a tiered discount when the full outfit set is selected. The component
// integrates with the cart and displays real-time pricing, stock status, and
// discount savings for the curated look.

"use client";

/**
 * Curated Complete-the-Look & Outfit Bundle Builder
 * Allows patrons to inspect and purchase complementary outfit sets with dynamic variant,
 * size, and attribute selection while applying tiered bundle discounts.
 */

import { useState, useMemo, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import type { Product, Variant, MixAndMatchConfig } from "@/types/ecommerce";
import { ShoppingBag, AlertCircle, CheckCircle2 } from "lucide-react";
import { getDynamicPrice } from "@/lib/data";
import { localizeText } from "@/lib/i18n-content";
import { KineticTitle } from "@/components/KineticTitle";
import { useTranslation } from "@/context/LanguageContext";

interface MixAndMatchProps {
  currentProduct: Product;
  allProducts: Product[];
}

export function MixAndMatch({ currentProduct, allProducts }: MixAndMatchProps) {
  const { addToCart, setCartOpen } = useCart();
  const { storeSettings } = useProducts();
  const currency = storeSettings?.currencySymbol || "$";

  const { t, language } = useTranslation();

  // Parse the Mix and Match configuration from the current product.
  const config: MixAndMatchConfig | null = useMemo(() => {
    const raw = currentProduct.mixAndMatchConfig;
    if (!raw) return null;
    if (typeof raw === "object") return raw as MixAndMatchConfig;
    if (typeof raw === "string") {
      try {
        return JSON.parse(raw) as MixAndMatchConfig;
      } catch (error) {
        console.warn("[MixAndMatch] Failed to parse mixAndMatchConfig JSON:", error);
        return null;
      }
    }
    return null;
  }, [currentProduct.mixAndMatchConfig]);

  const lookTitle = localizeText(currentProduct, language, "mamTitle", config?.lookTitle ?? "") || t("pdpMod.mix.lookTitleDefault", "Complete the Look");
  const lookQuote = localizeText(currentProduct, language, "mamQuote", config?.lookQuote ?? "") || t("pdpMod.mix.lookQuoteDefault", "A curated editorial styling selected by our master ateliers.");
  const modelImage = config?.modelImage || currentProduct.image;
  const bundleDiscountPercent = config?.discountPercent ?? 8;

  // Resolve the full list of unique products in the look (including the current product).
  const lookItems = useMemo(() => {
    const itemIds = config?.itemIds ?? [];
    const uniqueIds = Array.from(new Set([currentProduct.id, ...itemIds]));
    return uniqueIds
      .map((id) => allProducts.find((p) => p.id === id))
      .filter((p): p is Product => p !== undefined);
  }, [config?.itemIds, currentProduct.id, allProducts]);

  // State for selected product IDs and variant indices.
  const [selectedIds, setSelectedIds] = useState<number[]>(() => lookItems.map((item) => item.id));
  const [selectedVariants, setSelectedVariants] = useState<Record<number, number>>({});

  useEffect(() => {
    setSelectedIds(lookItems.map((item) => item.id));
  }, [lookItems]);

  const handleToggle = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  // Local state for per-product attribute selections (e.g., Size, Material).
  const [itemSpecs, setItemSpecs] = useState<Record<number, Record<string, string>>>(() => {
    const initial: Record<number, Record<string, string>> = {};
    lookItems.forEach((item) => {
      const specs: Record<string, string> = {};
      if (item.attributes && item.attributes.length > 0) {
        item.attributes.forEach((attr) => {
          specs[attr.name] = attr.values[0];
        });
      } else if (item.sizes && item.sizes.length > 0) {
        specs["Size"] = item.sizes[0];
      } else {
        specs["Size"] = "Standard";
      }
      initial[item.id] = specs;
    });
    return initial;
  });

  // Resolves the active selection for a product (price, stock, variant, specs).
  const resolveActiveSelection = useCallback((item: Product) => {
    const varIdx = selectedVariants[item.id] !== undefined ? selectedVariants[item.id] : 0;
    const selectedVar: Variant = item.variants?.[varIdx] || {
      color: "Default",
      image: item.image,
      price: item.price,
      oldPrice: item.oldPrice,
      stock: 35,
    };
    const specs = itemSpecs[item.id] || {};

    let price = item.price;
    let oldPrice = item.oldPrice || null;
    let stock = selectedVar.stock !== undefined && selectedVar.stock !== null && selectedVar.stock !== ""
      ? Number(selectedVar.stock)
      : 35;

    // If SKU matrix exists, use it for precise pricing and stock.
    if (item.attributes && item.attributes.length > 0 && item.skus) {
      const activeSKU = item.skus.find((skuItem) => {
        const matchesColor = skuItem.color.trim().toLowerCase() === selectedVar.color.trim().toLowerCase();
        const matchesSpecs = Object.entries(specs).every(
          ([k, v]) => (skuItem.specs[k] || "").trim().toLowerCase() === v.trim().toLowerCase()
        );
        return matchesColor && matchesSpecs;
      });

      if (activeSKU) {
        price = activeSKU.price;
        oldPrice = activeSKU.oldPrice || null;
        stock = Number(activeSKU.stock);
      } else {
        // Fallback to dynamic price calculation if no SKU matches.
        const selectedSize = specs["Size"] || "M";
        price = getDynamicPrice(item, varIdx, selectedSize);
        const activeVariantOldPrice = selectedVar?.oldPrice || item.oldPrice;
        const activeVariantPrice = selectedVar?.price || item.price;
        const premiumDiff = price - activeVariantPrice;
        oldPrice = activeVariantOldPrice ? activeVariantOldPrice + premiumDiff : null;
      }
    } else {
      // Fallback to dynamic price calculation.
      const selectedSize = specs["Size"] || "M";
      price = getDynamicPrice(item, varIdx, selectedSize);
      const activeVariantOldPrice = selectedVar?.oldPrice || item.oldPrice;
      const activeVariantPrice = selectedVar?.price || item.price;
      const premiumDiff = price - activeVariantPrice;
      oldPrice = activeVariantOldPrice ? activeVariantOldPrice + premiumDiff : null;
    }

    return { price, oldPrice, stock, selectedVar, specs };
  }, [selectedVariants, itemSpecs]);

  // The bundle discount applies only when all items in the look are selected.
  const isLookComplete = selectedIds.length === lookItems.length;
  const activeDiscountPercent = isLookComplete ? bundleDiscountPercent : 0;

  // Calculate the subtotal of selected items.
  const subtotal = useMemo(() => {
    return lookItems
      .filter((item) => selectedIds.includes(item.id))
      .reduce((sum, item) => {
        const { price } = resolveActiveSelection(item);
        return sum + price;
      }, 0);
  }, [selectedIds, lookItems, resolveActiveSelection]);

  const discountAmount = activeDiscountPercent > 0 ? Math.round(subtotal * (activeDiscountPercent / 100)) : 0;
  const finalPrice = subtotal - discountAmount;

  // Check if any selected item is out of stock.
  const hasOutOfStockSelectedItem = useMemo(() => {
    return lookItems
      .filter((item) => selectedIds.includes(item.id))
      .some((item) => {
        const { stock } = resolveActiveSelection(item);
        return stock === 0;
      });
  }, [selectedIds, lookItems, resolveActiveSelection]);

  // If the config is disabled or has no items, do not render the component.
  if (!config || !config.enabled || !config.itemIds || config.itemIds.length === 0) {
    return null;
  }

  // Adds all selected items to the cart with verified stock passthrough
  const handleAddLookToCart = () => {
    const activeItems = lookItems.filter((item) => selectedIds.includes(item.id));

    activeItems.forEach((item) => {
      const { price, stock, selectedVar, specs } = resolveActiveSelection(item);

      // Skip items that are truly out of stock
      if (stock <= 0) return;

      const finalPriceWithDiscount =
        isLookComplete && activeDiscountPercent > 0
          ? Math.round(price * (1 - activeDiscountPercent / 100))
          : price;

      let specsLabel = "";
      if (item.attributes && item.attributes.length > 0) {
        specsLabel = Object.entries(specs)
          .map(([k, v]) => `${k}:${v}`)
          .join(", ");
      } else {
        specsLabel = specs["Size"] || "M";
      }

      // Explicitly pass resolved stock to prevent fallback mismatches
      addToCart(
        item,
        { ...selectedVar, stock },
        specsLabel,
        false,
        finalPriceWithDiscount,
        isLookComplete ? price : null,
        "lookbook"
      );
    });

    setCartOpen(true);
  };

  return (
    <div className="border-t border-[var(--border)] mt-20 pt-16 font-sans animate-fadein select-none">
      <div className="text-left mb-10">
        <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-semibold">
          {t("pdpMod.mix.tagline", "Curated Atelier Styling")}
        </span>
        {/* Kinetic split-text editorial heading */}
        <KineticTitle
          text={t("pdpMod.mix.heading", "Mix & Match: Complete the Look")}
          as="h2"
          className="text-2xl md:text-3xl font-normal font-serif text-[var(--text)] tracking-wide"
        />
        <div className="w-10 h-0.5 bg-[var(--gold)] mt-4" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-[var(--card-bg)] border border-[var(--border)] rounded-[2.5rem] overflow-hidden p-6 md:p-10 shadow-sm relative text-left">
        {/* Editorial model image */}
        <div className="lg:col-span-5 relative aspect-[3/4] w-full rounded-2xl overflow-hidden border border-[var(--border)] group">
          <Image
            src={modelImage}
            alt={lookTitle}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-[2000ms]"
            sizes="(max-width: 1024px) 100vw, 400px"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent flex flex-col justify-end p-6">
            <span className="text-[9px] tracking-[0.3em] text-[var(--gold)] uppercase font-bold block mb-1">
              {t("pdpMod.mix.lookEditorial", "Look Editorial")}
            </span>
            <h3 className="font-serif text-xl text-white font-normal leading-tight">{lookTitle}</h3>
            <p className="text-[10px] text-white/70 leading-relaxed font-light italic mt-2.5 max-w-sm">
              &ldquo;{lookQuote}&rdquo;
            </p>
          </div>
        </div>

        {/* Items selection and customization panel */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-5">
            <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-2">
              <span className="text-[10px] uppercase tracking-widest text-[var(--gold)] font-bold">
                {t("pdpMod.mix.curations", "Atelier Curations ({selected}/{total} items selected)").replace("{selected}", String(selectedIds.length)).replace("{total}", String(lookItems.length))}
              </span>
              {isLookComplete ? (
                <span className="text-[8px] bg-green-500/10 text-green-600 font-bold px-2.5 py-0.5 rounded-full border border-green-500/20 uppercase tracking-wider flex items-center gap-1">
                  <CheckCircle2 size={10} /> {t("pdpMod.mix.fullBundleActive", "Full Bundle Active ({percent}% Off)").replace("{percent}", String(bundleDiscountPercent))}
                </span>
              ) : (
                <span className="text-[8px] bg-amber-500/10 text-amber-600 font-bold px-2.5 py-0.5 rounded-full border border-amber-500/20 uppercase tracking-wider flex items-center gap-1">
                  <AlertCircle size={10} /> {t("pdpMod.mix.fullSetRequired", "Full Set Required for Discount")}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-4">
              {lookItems.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                const currentVarIdx = selectedVariants[item.id] || 0;

                const { price, oldPrice, stock, selectedVar, specs } = resolveActiveSelection(item);
                const hasDiscount = oldPrice && oldPrice > price;
                const discountPct = hasDiscount && oldPrice ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;

                return (
                  <div
                    key={item.id}
                    className={`p-4 border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-300 ${
                      isSelected
                        ? "border-[var(--gold)]/50 bg-[var(--gold)]/5"
                        : "border-[var(--border)] bg-[var(--bg)]/10"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggle(item.id)}
                        className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
                        aria-label={t("pdpMod.mix.selectAria", "Select {title}").replace("{title}", item.title)}
                      />
                      <Link
                        href={`/product/${item.id}`}
                        className="relative w-12 h-16 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] shrink-0 block hover:border-[var(--gold)]/60 transition-colors"
                      >
                        <Image src={selectedVar.image} alt={item.title} fill className="object-cover" sizes="48px" />
                      </Link>
                      <div className="text-left min-w-0">
                        <span className="text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold block">
                          {item.category}
                        </span>

                        <Link href={`/product/${item.id}`} className="block group/title">
                          <h4
                            className={`font-serif text-xs leading-snug mt-0.5 truncate max-w-[130px] sm:max-w-[200px] group-hover/title:text-[var(--gold)] transition-colors ${
                              isSelected ? "text-[var(--text)] font-semibold" : "text-[var(--muted)]"
                            }`}
                          >
                            {item.title}
                          </h4>
                        </Link>

                        <div className="flex items-baseline gap-1.5 mt-1">
                          <span className="text-xs font-bold text-[var(--text)]">
                            {currency}{price.toLocaleString()}
                          </span>
                          {hasDiscount && (
                            <>
                              <span className="text-[9px] text-[var(--muted)] line-through font-light">
                                {currency}{oldPrice?.toLocaleString()}
                              </span>
                              <span className="text-[8px] text-red-600 font-medium">(-{discountPct}%)</span>
                            </>
                          )}
                        </div>

                        <div className="mt-1 select-none">
                          {stock === 0 ? (
                            <span className="text-[7px] uppercase tracking-wider font-extrabold bg-red-500/10 text-red-500 px-1.5 py-0.5 rounded">
                              {t("pdpMod.mix.fullyReserved", "Fully Reserved")}
                            </span>
                          ) : stock <= 5 ? (
                            <span className="text-[7px] uppercase tracking-wider font-extrabold bg-amber-500/10 text-amber-500 px-1.5 py-0.5 rounded animate-pulse">
                              {t("pdpMod.mix.lowStock", "Low Stock ({stock})").replace("{stock}", String(stock))}
                            </span>
                          ) : (
                            <span className="text-[7px] uppercase tracking-wider font-extrabold bg-green-500/10 text-green-500 px-1.5 py-0.5 rounded">
                              {t("pdpMod.mix.inStock", "In Stock ({stock})").replace("{stock}", String(stock))}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div
                      className={`flex gap-1.5 flex-wrap ${
                        isSelected ? "opacity-100" : "opacity-30 pointer-events-none"
                      }`}
                    >
                      {item.variants && item.variants.length > 1 && (
                        <select
                          value={currentVarIdx}
                          onChange={(e) =>
                            setSelectedVariants((prev) => ({
                              ...prev,
                              [item.id]: parseInt(e.target.value, 10),
                            }))
                          }
                          className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-2.5 py-1 text-[9px] font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                        >
                          {item.variants.map((v, idx) => (
                            <option key={idx} value={idx}>
                              {v.color}
                            </option>
                          ))}
                        </select>
                      )}

                      {item.attributes && item.attributes.length > 0 ? (
                        item.attributes.map((attr) => (
                          <select
                            key={attr.name}
                            value={specs[attr.name] || attr.values[0]}
                            onChange={(e) =>
                              setItemSpecs((prev) => ({
                                ...prev,
                                [item.id]: {
                                  ...prev[item.id],
                                  [attr.name]: e.target.value,
                                },
                              }))
                            }
                            className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-2.5 py-1 text-[9px] font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                          >
                            {attr.values.map((val) => (
                              <option key={val} value={val}>
                                {t("pdpMod.mix.attrOption", "{name}: {value}").replace("{name}", attr.name).replace("{value}", val)}
                              </option>
                            ))}
                          </select>
                        ))
                      ) : item.sizes && item.sizes.length > 0 ? (
                        <select
                          value={specs["Size"] || item.sizes[0]}
                          onChange={(e) =>
                            setItemSpecs((prev) => ({
                              ...prev,
                              [item.id]: {
                                ...prev[item.id],
                                Size: e.target.value,
                              },
                            }))
                          }
                          className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-2.5 py-1 text-[9px] font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                        >
                          {item.sizes.map((sz) => (
                            <option key={sz} value={sz}>
                              {t("pdpMod.mix.sizeOption", "Size: {size}").replace("{size}", sz)}
                            </option>
                          ))}
                        </select>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pricing summary and add-to-cart button */}
          <div className="border-t border-[var(--border)] pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-2">
            <div className="text-left font-sans select-none space-y-1">
              <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-semibold">
                {t("pdpMod.mix.totalPayable", "Total Payable Amount")}
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[var(--gold)] font-serif">
                  {currency}{finalPrice.toLocaleString()}
                </span>
                {isLookComplete && bundleDiscountPercent > 0 && (
                  <span className="text-xs text-[var(--muted)] line-through font-light">
                    {currency}{subtotal.toLocaleString()}
                  </span>
                )}
              </div>

              {isLookComplete ? (
                <span className="text-[8.5px] text-green-600 font-bold uppercase tracking-widest block bg-green-500/10 px-2.5 py-1 rounded-lg border border-green-500/20">
                  {t("pdpMod.mix.bundleApplied", "🎉 {percent}% Outfit Set Bundle Discount Applied! (Save {currency}{amount})").replace("{percent}", String(bundleDiscountPercent)).replace("{currency}", currency).replace("{amount}", discountAmount.toLocaleString())}
                </span>
              ) : (
                <span className="text-[8.5px] text-amber-600 font-bold uppercase tracking-widest block bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
                  {t("pdpMod.mix.unlock", "⚠️ Select all {count} pieces to unlock {percent}% Complete-Look Discount.").replace("{count}", String(lookItems.length)).replace("{percent}", String(bundleDiscountPercent))}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleAddLookToCart}
              disabled={selectedIds.length === 0 || hasOutOfStockSelectedItem}
              className="py-3.5 px-8 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-semibold uppercase tracking-widest text-[10px] rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer w-full sm:w-auto shadow-md border border-transparent hover:border-[var(--gold)]"
            >
              {hasOutOfStockSelectedItem ? (
                <>{t("pdpMod.mix.outOfStockSelected", "Out of Stock Items Selected")}</>
              ) : (
                <>
                  <ShoppingBag size={13} />
                  {isLookComplete
                    ? t("pdpMod.mix.addComplete", "Add Complete Look to Bag ({count} Items)").replace("{count}", String(selectedIds.length))
                    : t("pdpMod.mix.addSelected", "Add Selected Items to Bag ({count} Items)").replace("{count}", String(selectedIds.length))}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MixAndMatch;
