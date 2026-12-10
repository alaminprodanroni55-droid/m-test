"use client";

import type { Dispatch, SetStateAction } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";

import type {
  Product,
  Variant,
} from "@/types/ecommerce";

export function useProductCartActions({ product, activeVariant, selectedSize, selectedSpecs, giftWrap, giftNote, giftRibbonColor, monogramEnabled, monogramText, monogramFont, monogramFoil, mtmActive, mtmSpecs, finalPriceWithAddons, RIBBON_OPTIONS, setIsMonogramFocused, setAdded }: { product: Product | null; activeVariant: Variant; selectedSize: string; selectedSpecs: Record<string, string>; giftWrap: boolean; giftNote: string; giftRibbonColor: "gold" | "red" | "navy" | "emerald"; monogramEnabled: boolean; monogramText: string; monogramFont: "serif" | "script" | "block" | "gothic"; monogramFoil: "gold" | "silver" | "rosegold" | "deboss"; mtmActive: boolean; mtmSpecs: string; finalPriceWithAddons: number; RIBBON_OPTIONS: { id: string; label: string; bg: string }[]; setIsMonogramFocused: Dispatch<SetStateAction<boolean>>; setAdded: Dispatch<SetStateAction<boolean>> }) {

  const router = useRouter();
  const { addToCart, setCartOpen } = useCart();
  const { showToast } = useFeedback();
  const { t } = useTranslation();

  // Validates the current selection, builds the specs string, and adds the
  // item to the cart. Returns false when validation fails so callers can
  // abort follow-up navigation.
  const handleAddToCart = (): boolean => {
    if (!product) return false;
    // Monogram requires actual text when the option is toggled on.
    if (monogramEnabled && !monogramText.trim()) {
      showToast(t("pdp.monogramRequiredToast", "Please enter your name or initials for monogramming."), "error");
      setIsMonogramFocused(true);
      return false;
    }

    // Made-to-measure requires measurements to have been filled in.
    if (mtmActive && (!mtmSpecs || mtmSpecs === "Pending Specs")) {
      showToast(t("pdp.mtmIncompleteToast", "Please complete all measurement fields in the Made-to-Measure section."), "error");
      return false;
    }

    let specsLabel = "";
    if (product.attributes && product.attributes.length > 0) {
      specsLabel = Object.entries(selectedSpecs).map(([k, v]) => `${k}:${v}`).join(", ");
    } else if (product.sizes && product.sizes.length > 0) {
      specsLabel = selectedSize || product.sizes[0];
    } else {
      specsLabel = "Standard";
    }

    // Bespoke measurements are appended to the base SKU so the original
    // product identity stays intact for cart and order processing.
    if (mtmActive && mtmSpecs && mtmSpecs !== "Pending Specs") {
      specsLabel += ` (${mtmSpecs})`;
    }

    // Gift wrap details (ribbon color + printed message) go into the specs.
    if (giftWrap) {
      const ribbonName = RIBBON_OPTIONS.find(r => r.id === giftRibbonColor)?.label || "Gold";
      specsLabel += ` (Gift Wrapped: ${ribbonName} Silk Ribbon)`;
      if (giftNote.trim()) specsLabel += ` (Card Note: "${giftNote.trim()}")`;
    }

    // Monogram details (text + font + foil finish) go into the specs too.
    if (monogramEnabled && monogramText.trim()) {
      specsLabel += ` (Monogram: ${monogramText} | Font: ${monogramFont.toUpperCase()} | Finish: ${monogramFoil.toUpperCase()})`;
    }

    addToCart(product, activeVariant, specsLabel, true, finalPriceWithAddons, finalPriceWithAddons);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);

    return true;
  };

  // Buy Now = add to cart, then straight to checkout. Aborts if validation
  // failed so the customer can fix it without leaving the page.
  const handleBuyNow = () => {
    const isAddedSuccessfully = handleAddToCart();

    if (!isAddedSuccessfully) return;

    setCartOpen(false);
    router.push("/checkout");
  };

  return {
    handleAddToCart,
    handleBuyNow,
  };
}

export type CartModel = ReturnType<typeof useProductCartActions>;
