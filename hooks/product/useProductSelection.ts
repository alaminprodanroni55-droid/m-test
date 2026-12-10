"use client";

import { useState, useEffect } from "react";
import type { Dispatch, SetStateAction, RefObject } from "react";
import { useCart } from "@/context/CartContext";
import { useTranslation } from "@/context/LanguageContext";

import type {
  Product,
  StoreOutlet,
} from "@/types/ecommerce";

export function useProductSelection({ productId, product, initialOutlets, mainBuySectionRef, setExpandedTabIndices }: { productId: string; product: Product | null; initialOutlets: StoreOutlet[]; mainBuySectionRef: RefObject<HTMLDivElement | null>; setExpandedTabIndices: Dispatch<SetStateAction<Record<number, boolean>>> }) {

  const { setHideBottomNav } = useCart();
  const { t } = useTranslation();

  // Variant, spec, and personalization selection.
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedSpecs, setSelectedSpecs] = useState<Record<string, string>>({});
  const [added, setAdded] = useState(false);
  const [outlets, _setOutlets] = useState<StoreOutlet[]>(initialOutlets);
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftNote, setGiftNote] = useState("");
  const [giftRibbonColor, setGiftRibbonColor] = useState<"gold" | "red" | "navy" | "emerald">("gold");

  const RIBBON_OPTIONS = [
    { id: "gold", label: "Signature Gold", bg: "bg-[#C5A880]" },
    { id: "red", label: "Crimson Red", bg: "bg-red-800" },
    { id: "navy", label: "Royal Navy", bg: "bg-blue-900" },
    { id: "emerald", label: "Emerald Green", bg: "bg-emerald-800" },
  ];

  // Monogram customization.
  const [monogramEnabled, setMonogramEnabled] = useState(false);
  const [monogramText, setMonogramText] = useState("");
  const [monogramFont, setMonogramFont] = useState<"serif" | "script" | "block" | "gothic">("serif");
  const [monogramFoil, setMonogramFoil] = useState<"gold" | "silver" | "rosegold" | "deboss">("gold");

  // Made-to-measure. Premium price is added to the base when active.
  const [mtmActive, setMtmActive] = useState(false);
  const [mtmSpecs, setMtmSpecs] = useState("");
  const [mtmPremium, setMtmPremium] = useState(0);

  const [showStickyBar, setShowStickyBar] = useState(false);

  const ribbonLabel = (label: string, id: string) => {
    const key = id === "gold" ? "pdp.ribbonGold" : id === "red" ? "pdp.ribbonRed" : id === "navy" ? "pdp.ribbonNavy" : id === "emerald" ? "pdp.ribbonEmerald" : null;
    return key ? t(key, label) : label;
  };

  // Observe primary purchase box and sync sticky bar with mobile navigation visibility
  useEffect(() => {
    if (!mainBuySectionRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const isPastMainBuy = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        setShowStickyBar(isPastMainBuy);
        setHideBottomNav(isPastMainBuy);
      },
      { threshold: 0 }
    );
    observer.observe(mainBuySectionRef.current);

    return () => {
      observer.disconnect();
      setHideBottomNav(false);
    };
  }, [product, setHideBottomNav, mainBuySectionRef]);

  // Reset variant/size/gift options whenever the product changes.
  useEffect(() => {
    setSelectedVariantIndex(0);
    setGiftWrap(false);
    setGiftNote("");
    if (product?.sizes && product.sizes.length > 0) {
      setSelectedSize(product.sizes[0]);
    } else {
      setSelectedSize("");
    }
  }, [productId, product]);

  // Default each spec dropdown to the first value in its list.
  useEffect(() => {
    if (product?.attributes && product.attributes.length > 0) {
      const defaults: Record<string, string> = {};
      product.attributes.forEach((attr) => {
        if (attr.values && attr.values.length > 0) {
          defaults[attr.name] = attr.values[0];
        }
      });
      setSelectedSpecs(defaults);
    } else {
      setSelectedSpecs({});
    }
  }, [productId, product]);

  const toggleTabIndex = (idx: number) => {
    setExpandedTabIndices((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  return {
    selectedVariantIndex,
    setSelectedVariantIndex,
    selectedSize,
    setSelectedSize,
    selectedSpecs,
    setSelectedSpecs,
    added,
    setAdded,
    outlets,
    _setOutlets,
    giftWrap,
    setGiftWrap,
    giftNote,
    setGiftNote,
    giftRibbonColor,
    setGiftRibbonColor,
    monogramEnabled,
    setMonogramEnabled,
    monogramText,
    setMonogramText,
    monogramFont,
    setMonogramFont,
    monogramFoil,
    setMonogramFoil,
    mtmActive,
    setMtmActive,
    mtmSpecs,
    setMtmSpecs,
    mtmPremium,
    setMtmPremium,
    showStickyBar,
    setShowStickyBar,
    RIBBON_OPTIONS,
    ribbonLabel,
    toggleTabIndex,
  };
}

export type SelectionModel = ReturnType<typeof useProductSelection>;
