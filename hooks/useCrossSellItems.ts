// hooks/useCrossSellItems.ts
//
// Resolves Frequently-Bought-Together recommendations for the cart: admin
// FBT configs first, then a closest-price fallback — always filtered to
// orderable (in-stock or untracked-stock) products not already in the cart.
"use client";

import { useMemo } from "react";
import { useProducts } from "@/context/ProductsContext";
import { useCart } from "@/context/CartContext";
import { isProductOrderable } from "@/lib/cartCalculations";
import type { Product } from "@/types/ecommerce";

export function useCrossSellItems(): Product[] {
  const { cart } = useCart();
  const { products } = useProducts();

  return useMemo(() => {
    if (!products || products.length === 0) return [];
    const cartProductIds = new Set(cart.map((item) => item.id));

    let adminRecommendedIds: number[] = [];
    cart.forEach((cartItem) => {
      const matchedProd = products.find((p) => p.id === cartItem.id);
      if (matchedProd && matchedProd.fbtConfig) {
        try {
          const config = typeof matchedProd.fbtConfig === "string"
            ? JSON.parse(matchedProd.fbtConfig)
            : matchedProd.fbtConfig;
          if (config && Array.isArray(config.productIds)) {
            adminRecommendedIds.push(...config.productIds);
          }
        } catch (error) {
          console.warn("[useCrossSellItems] Failed to parse product fbtConfig:", error);
        }
      }
    });

    adminRecommendedIds = Array.from(new Set(adminRecommendedIds)).filter((id) => !cartProductIds.has(id));
    const adminRecommendedProducts = adminRecommendedIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => p !== undefined && isProductOrderable(p));

    if (adminRecommendedProducts.length > 0) {
      return adminRecommendedProducts.slice(0, 3);
    }

    const candidates = products.filter((p) => !cartProductIds.has(p.id) && isProductOrderable(p));
    candidates.sort((a, b) => a.price - b.price);
    return candidates.slice(0, 3);
  }, [products, cart]);
}
