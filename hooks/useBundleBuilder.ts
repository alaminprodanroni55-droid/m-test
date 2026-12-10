// hooks/useBundleBuilder.ts

import { useState, useEffect, useMemo } from "react";
import type { Product, Variant } from "@/types/ecommerce";
import { findMatchingSKU, getProductBundleConfig } from "@/lib/cartCalculations";

export interface BundleSlotState {
  variantIndex: number;
  specs: Record<string, string>;
}

export interface ResolvedSlotItem {
  variant: Variant;
  specsLabel: string;
  price: number;
  oldPrice?: number;
  stock: number;
}

export default function useBundleBuilder(
  product: Product,
  selectedVariantIndex: number,
  selectedSize: string,
  addToCart: (
    product: Product,
    variant: Variant,
    size: string,
    openDrawer?: boolean,
    customPrice?: number | null,
    originalPrice?: number | null,
    promoType?: "bundle" | "lookbook" | "standard" // <-- Vercel Type Fix
  ) => void,
  setCartOpen: (open: boolean) => void,
  showToast?: (msg: string, type?: "success" | "error" | "info") => void
) {
  const [bundleSize, setBundleSize] = useState<number>(2);

  const safeVariants: Variant[] = useMemo(() => {
    return product.variants && product.variants.length > 0
      ? product.variants
      : [{ color: "Default", image: product.image, price: product.price, stock: 35 }];
  }, [product]);

  const defaultSpecs = useMemo(() => {
    const specs: Record<string, string> = {};
    if (product.attributes && product.attributes.length > 0) {
      product.attributes.forEach((attr) => {
        specs[attr.name] = attr.values[0] || "";
      });
    } else if (product.sizes && product.sizes.length > 0) {
      specs["Size"] = selectedSize || product.sizes[0];
    } else {
      specs["Size"] = "Standard";
    }
    return specs;
  }, [product, selectedSize]);

  const [slotStates, setSlotStates] = useState<BundleSlotState[]>([
    { variantIndex: selectedVariantIndex || 0, specs: { ...defaultSpecs } },
    { variantIndex: (selectedVariantIndex + 1) % Math.max(1, safeVariants.length), specs: { ...defaultSpecs } },
    { variantIndex: (selectedVariantIndex + 2) % Math.max(1, safeVariants.length), specs: { ...defaultSpecs } },
  ]);

  // [FIX] Synchronize Slot 0 variant without erasing user's custom specs selection
  useEffect(() => {
    setSlotStates((prev) => {
      const next = [...prev];
      if (next[0]) {
        next[0] = {
          ...next[0],
          variantIndex: selectedVariantIndex < safeVariants.length ? selectedVariantIndex : 0,
        };
      }
      return next;
    });
  }, [selectedVariantIndex, safeVariants.length]);

  const bundleConfig = useMemo(() => {
    return getProductBundleConfig(product);
  }, [product]);

  const bundleDiscountPercent = useMemo(() => {
    if (!bundleConfig.enabled) return 0;
    if (bundleSize === 2) return bundleConfig.duoDiscount;
    if (bundleSize === 3) return bundleConfig.trioDiscount;
    return 0;
  }, [bundleSize, bundleConfig]);

  const resolvedSlots = useMemo<ResolvedSlotItem[]>(() => {
    return slotStates.slice(0, bundleSize).map((slot) => {
      const activeVariant = safeVariants[slot.variantIndex] || safeVariants[0];

      let specsLabel = "";
      if (product.attributes && product.attributes.length > 0) {
        specsLabel = Object.entries(slot.specs)
          .map(([k, v]) => `${k}:${v}`)
          .join(", ");
      } else {
        specsLabel = slot.specs["Size"] || "Standard";
      }

      let price = Number(activeVariant.price || product.price);
      let oldPrice = activeVariant.oldPrice ? Number(activeVariant.oldPrice) : (product.oldPrice ? Number(product.oldPrice) : undefined);
      let stock = typeof activeVariant.stock === "number" ? activeVariant.stock : 35;

      const matchedSku = findMatchingSKU(product.skus, activeVariant.color, specsLabel);
      if (matchedSku) {
        if (Number(matchedSku.price) > 0) price = Number(matchedSku.price);
        if (matchedSku.oldPrice && Number(matchedSku.oldPrice) > 0) oldPrice = Number(matchedSku.oldPrice);
        if (typeof matchedSku.stock === "number") stock = matchedSku.stock;
      }

      return {
        variant: activeVariant,
        specsLabel,
        price,
        oldPrice,
        stock: Math.max(0, stock),
      };
    });
  }, [slotStates, bundleSize, safeVariants, product]);

  // [FIX] Duplicate Variant / SKU Total Stock Aggregator: prevents overselling
  const isStockInsufficient = useMemo(() => {
    const requiredStockMap = new Map<string, { requested: number; available: number }>();

    for (const slot of resolvedSlots) {
      const key = `${slot.variant.color}-${slot.specsLabel}`.toLowerCase();
      const current = requiredStockMap.get(key) || { requested: 0, available: slot.stock };
      current.requested += 1;
      requiredStockMap.set(key, current);
    }

    for (const { requested, available } of requiredStockMap.values()) {
      if (requested > available || available <= 0) {
        return true;
      }
    }

    return false;
  }, [resolvedSlots]);

  const originalSubtotal = useMemo(() => {
    return resolvedSlots.reduce((sum, slot) => sum + slot.price, 0);
  }, [resolvedSlots]);

  const discountAmount = useMemo(() => {
    return bundleDiscountPercent > 0
      ? Math.round(originalSubtotal * (bundleDiscountPercent / 100))
      : 0;
  }, [originalSubtotal, bundleDiscountPercent]);

  const finalBundlePrice = originalSubtotal - discountAmount;

  const handleSlotVariantChange = (slotIndex: number, variantIndex: number) => {
    setSlotStates((prev) => {
      const next = [...prev];
      next[slotIndex] = { ...next[slotIndex], variantIndex };
      return next;
    });
  };

  const handleSlotSpecChange = (slotIndex: number, specKey: string, specVal: string) => {
    setSlotStates((prev) => {
      const next = [...prev];
      const currentSpecs = { ...next[slotIndex].specs };
      currentSpecs[specKey] = specVal;
      next[slotIndex] = { ...next[slotIndex], specs: currentSpecs };
      return next;
    });
  };

  const applySmartPopularMix = () => {
    setBundleSize(3);
    setSlotStates((prev) => {
      return prev.map((slot, idx) => ({
        variantIndex: idx % Math.max(1, safeVariants.length),
        specs: { ...defaultSpecs },
      }));
    });
  };

  const handleAddBundleToCart = (
    addBundleToCartFn?: (
      prod: Product,
      items: { variant: Variant; size: string; price: number; originalPrice: number }[]
    ) => void
  ) => {
    if (isStockInsufficient) {
      if (showToast) showToast("Selected combination exceeds available stock.", "error");
      return;
    }

    const bundleItemsPayload = resolvedSlots.map((slot) => {
      const discountedUnit = bundleDiscountPercent > 0
        ? Math.round(slot.price * (1 - bundleDiscountPercent / 100))
        : slot.price;

      return {
        variant: slot.variant,
        size: slot.specsLabel,
        price: discountedUnit,
        originalPrice: slot.price,
      };
    });

    if (addBundleToCartFn) {
      addBundleToCartFn(product, bundleItemsPayload);
    } else {
      bundleItemsPayload.forEach((b) => {
        addToCart(product, b.variant, b.size, false, b.price, b.originalPrice, "bundle");
      });
      setCartOpen(true);
    }
  };

  return {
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
  };
}
