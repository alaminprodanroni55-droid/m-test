"use client";

import { useMemo } from "react";
import { getDynamicPrice } from "@/lib/data";
import { sanitizeBnplConfig } from "@/lib/bnplConfig";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";

import type {
  Product,
  StoreSettings,
} from "@/types/ecommerce";

export function useProductPricing({ product, currency, selectedVariantIndex, selectedSize, selectedSpecs, monogramEnabled, mtmActive, mtmPremium, initialRelatedProducts, storeSettings }: { product: Product | null; currency: string; selectedVariantIndex: number; selectedSize: string; selectedSpecs: Record<string, string>; monogramEnabled: boolean; mtmActive: boolean; mtmPremium: number; initialRelatedProducts: Product[]; storeSettings: StoreSettings | null }) {

  const { isInWishlist } = useCart();
  const { products: allProducts } = useProducts();

  const safeVariants = product
    ? Array.isArray(product.variants) && product.variants.length > 0
      ? product.variants
      : [{ color: "Default", image: product.image, price: product.price, oldPrice: product.oldPrice ?? undefined }]
    : [];

  const activeVariant = safeVariants[selectedVariantIndex] || safeVariants[0];

  // Matches the current color + spec combination against the product's SKU
  // matrix to find an exact SKU record (if one exists).
  const activeSKU = useMemo(() => {
    if (!product || !activeVariant) return null;
    if (!product.skus || !Array.isArray(product.skus) || product.skus.length === 0) {
      return null;
    }

    return product.skus.find((skuItem) => {
      const matchesColor =
        !skuItem.color ||
        skuItem.color.trim().toLowerCase() === "default" ||
        skuItem.color.trim().toLowerCase() === activeVariant.color.trim().toLowerCase();

      const matchesSpecs = Object.entries(selectedSpecs).every(([key, val]) => {
        const skuVal = skuItem.specs?.[key];
        return skuVal && skuVal.trim().toLowerCase() === val.trim().toLowerCase();
      });

      return matchesColor && matchesSpecs;
    }) || null;
  }, [product, activeVariant, selectedSpecs]);

  // SKU price overrides the variant/dynamic price when a matching SKU exists.
  const currentPrice = activeSKU 
    ? Number(activeSKU.price) 
    : (product ? getDynamicPrice(product, selectedVariantIndex, selectedSize) : 0);
  
  const baseVariantPrice = product && activeVariant ? (activeVariant.price || product.price) : 0;
  const baseVariantOldPrice = product && activeVariant ? (activeVariant.oldPrice || product.oldPrice || null) : null;
  const priceSurcharge = currentPrice - baseVariantPrice;

  const currentOldPrice = activeSKU
    ? (activeSKU.oldPrice ? Number(activeSKU.oldPrice) : null)
    : (baseVariantOldPrice ? baseVariantOldPrice + priceSurcharge : null);

  const rawStock = activeSKU ? activeSKU.stock : (activeVariant?.stock ?? 0);
  // Stock that is missing or untracked ("") stays null — the UI then says
  // stock is confirmed with the concierge instead of inventing a number.
  const currentStock: number | null =
    typeof rawStock === "number" && Number.isFinite(rawStock)
      ? rawStock
      : rawStock
        ? (Number(rawStock) || null)
        : null;
  
  const dynamicMonogramFee = Number(storeSettings?.monogramFee ?? 15);
  const finalPriceWithAddons = currentPrice + (monogramEnabled ? dynamicMonogramFee : 0) + (mtmActive ? mtmPremium : 0);

  const hasDiscount = currentOldPrice && currentOldPrice > currentPrice;
  const discountPct = hasDiscount && currentOldPrice ? Math.round(((currentOldPrice - currentPrice) / currentOldPrice) * 100) : 0;
  const isWishlisted = product ? isInWishlist(product.id) : false;

  // Prefer server-provided related products. Otherwise fall back to
  // same-category items first, padded with closest-in-price from other
  // categories to reach 6.
  const relatedProducts = useMemo(() => {
    if (initialRelatedProducts && initialRelatedProducts.length > 0) {
      return initialRelatedProducts;
    }
    if (!product || !allProducts || allProducts.length === 0) return [];

    const sameCategory = allProducts.filter(
      (p) => p.id !== product.id && p.category.toLowerCase().trim() === product.category.toLowerCase().trim()
    );

    if (sameCategory.length >= 4) {
      return sameCategory.slice(0, 6);
    }

    const otherProducts = allProducts.filter(
      (p) => p.id !== product.id && p.category.toLowerCase().trim() !== product.category.toLowerCase().trim()
    );

    otherProducts.sort(
      (a, b) => Math.abs(a.price - product.price) - Math.abs(b.price - product.price)
    );

    return [...sameCategory, ...otherProducts].slice(0, 6);
  }, [product, allProducts, initialRelatedProducts]);

  // Falls back to a fully-enabled config when the product has no explicit
  // bnplConfig set. Malformed counts (zero/negative/NaN via API or imported
  // JSON) are clamped so installment math never divides by an invalid value.
  const bnplConfig = useMemo(() => sanitizeBnplConfig(product?.bnplConfig), [product?.bnplConfig]);

  const hasKlarna = bnplConfig.enableKlarna !== false;
  const hasAfterpay = bnplConfig.enableAfterpay !== false;
  const hasEmi = bnplConfig.enableEmi !== false;
  const isAnyBnplActive = bnplConfig.enabled !== false && (hasKlarna || hasAfterpay || hasEmi);

  const emiTenuresList = useMemo(
    () => (bnplConfig.emiTenures && bnplConfig.emiTenures.length > 0 ? bnplConfig.emiTenures : [3, 6, 12, 24]),
    [bnplConfig.emiTenures]
  );
  const primaryEmiTenure = emiTenuresList[0] || 6;

  // Picks which tab to open by default when the customer clicks the BNPL
  // widget: Klarna > Afterpay > EMI.
  const bnplButtonInfo = useMemo(() => {
    if (!hasKlarna && !hasAfterpay && hasEmi) {
      return {
        tab: "emi" as const,
        label: `Bank EMI from ${currency}${(finalPriceWithAddons / Math.max(...emiTenuresList)).toFixed(2)}/mo (${emiTenuresList.join(", ")} Months)`,
      };
    }
    if (hasKlarna) {
      const kCount = bnplConfig.klarnaInstallments || 4;
      return {
        tab: "klarna" as const,
        label: `Pay in ${kCount}× ${currency}${(finalPriceWithAddons / kCount).toFixed(2)} (Bi-Weekly)`,
      };
    }
    if (hasAfterpay) {
      const aCount = bnplConfig.afterpayInstallments || 3;
      return {
        tab: "afterpay" as const,
        label: `Pay in ${aCount}× ${currency}${(finalPriceWithAddons / aCount).toFixed(2)} / month`,
      };
    }
    return {
      tab: "emi" as const,
      label: `Bank EMI from ${currency}${(finalPriceWithAddons / primaryEmiTenure).toFixed(2)}/mo`,
    };
  }, [hasKlarna, hasAfterpay, hasEmi, bnplConfig, finalPriceWithAddons, emiTenuresList, primaryEmiTenure, currency]);

  return {
    safeVariants,
    activeVariant,
    activeSKU,
    currentPrice,
    baseVariantPrice,
    baseVariantOldPrice,
    priceSurcharge,
    currentOldPrice,
    rawStock,
    currentStock,
    dynamicMonogramFee,
    finalPriceWithAddons,
    hasDiscount,
    discountPct,
    isWishlisted,
    relatedProducts,
    bnplConfig,
    hasKlarna,
    hasAfterpay,
    hasEmi,
    isAnyBnplActive,
    emiTenuresList,
    primaryEmiTenure,
    bnplButtonInfo,
  };
}

export type PricingModel = ReturnType<typeof useProductPricing>;
