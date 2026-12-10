// __tests__/unit/cartCalculations.test.ts
// This test suite directly verifies the cart calculation logic implemented in
// lib/cartCalculations.ts. It covers the two primary exported functions:
// recalculateCartItems() (which applies bundle discounts per item) and
// calculateCartPricing() (which computes the full pricing summary including
// taxes, shipping, and milestone-based savings). These tests ensure that the
// core shopping cart math remains correct as the business rules evolve.

import { calculateCartPricing, recalculateCartItems } from "@/lib/cartCalculations";
import type { CartItem, Product } from "@/types/ecommerce";

describe("Direct Production Cart Calculations (lib/cartCalculations.ts)", () => {
  // Reusable mock product catalog. The first product has bundle discount
  // configuration (duo/trio), while the second is a regular item used for
  // shipping and milestone tests.
  const mockProducts: Product[] = [
    {
      id: 1,
      title: "Signature Cashmere Scarf",
      category: "Apparel",
      price: 100,
      rating: 5,
      reviewsCount: 20,
      image: "/scarf.jpg",
      variants: [{ color: "Camel", image: "/scarf.jpg", price: 100, stock: 50 }],
      bundleConfig: { duoDiscount: 10, trioDiscount: 20 },
    },
    {
      id: 2,
      title: "Saddle Leather Bag",
      category: "Travel",
      price: 300,
      rating: 4.9,
      reviewsCount: 15,
      image: "/bag.jpg",
      variants: [{ color: "Tan", image: "/bag.jpg", price: 300, stock: 20 }],
    },
  ];

  describe("recalculateCartItems()", () => {
    // The bundle discount applies per item when the same product is purchased
    // in multiples of 2 or 3. This test confirms the 10% duo discount.
    test("applies 10% Duo discount to individual item price when 2 pieces are added", () => {
      const rawCart: CartItem[] = [
        {
          cartItemId: "1-Camel-Standard",
          id: 1,
          name: "Signature Cashmere Scarf",
          price: 100,
          originalPrice: 100,
          quantity: 2,
          color: "Camel",
          size: "Standard",
          image: "/scarf.jpg",
          promoType: "bundle",
        },
      ];

      const recalculated = recalculateCartItems(rawCart, mockProducts);
      // 10% off of 100 = 90 per unit
      expect(recalculated[0].price).toBe(90);
      expect(recalculated[0].originalPrice).toBe(100);
    });

    // Verifies that the trio discount (20%) is correctly applied when quantity
    // reaches 3.
    test("applies 20% Trio discount to individual item price when 3 pieces are added", () => {
      const rawCart: CartItem[] = [
        {
          cartItemId: "1-Camel-Standard",
          id: 1,
          name: "Signature Cashmere Scarf",
          price: 100,
          originalPrice: 100,
          quantity: 3,
          color: "Camel",
          size: "Standard",
          image: "/scarf.jpg",
          promoType: "bundle",
        },
      ];

      const recalculated = recalculateCartItems(rawCart, mockProducts);
      // 20% off of 100 = 80
      expect(recalculated[0].price).toBe(80);
    });
  });

  describe("calculateCartPricing()", () => {
    // Checks the full pricing summary for a single item without bundle savings.
    // Ensures tax is calculated on the subtotal and shipping is added when the
    // free shipping threshold is not met.
    test("correctly calculates pricing summary, taxes, and shipping threshold", () => {
      const cart: CartItem[] = [
        {
          cartItemId: "1-Camel-Standard",
          id: 1,
          name: "Signature Cashmere Scarf",
          price: 100,
          originalPrice: 100,
          quantity: 1,
          color: "Camel",
          size: "Standard",
          image: "/scarf.jpg",
        },
      ];

      const pricing = calculateCartPricing({
        cart,
        products: mockProducts,
        selectedRegionId: "zone-1",
        shippingZones: [{ id: "zone-1", regionName: "Domestic", taxRate: 10, shippingCharge: 15 }],
      });

      expect(pricing.originalGrossTotal).toBe(100);
      expect(pricing.bundleSavings).toBe(0);
      expect(pricing.isFreeShippingUnlocked).toBe(false); // subtotal < 150
      expect(pricing.shippingCost).toBe(15);
      expect(pricing.taxCost).toBe(10); // 10% of 100
      expect(pricing.totalAmount).toBe(125); // 100 + 15 + 10
    });

    // Confirms that when the cart subtotal exceeds milestone thresholds,
    // free shipping is unlocked and additional percentage discounts are applied.
    test("unlocks free shipping and milestone discounts when subtotal exceeds thresholds", () => {
      const cart: CartItem[] = [
        {
          cartItemId: "2-Tan-Standard",
          id: 2,
          name: "Saddle Leather Bag",
          price: 300,
          originalPrice: 300,
          quantity: 1,
          color: "Tan",
          size: "Standard",
          image: "/bag.jpg",
        },
      ];

      const pricing = calculateCartPricing({
        cart,
        products: mockProducts,
        cartProgressBarConfig: JSON.stringify({ tier1: 150, tier2: 300, tier2Discount: 10, tier3: 500 }),
        selectedRegionId: "zone-1",
        shippingZones: [{ id: "zone-1", regionName: "Domestic", taxRate: 5, shippingCharge: 20 }],
      });

      expect(pricing.originalGrossTotal).toBe(300);
      expect(pricing.tier2Savings).toBe(30); // 10% of 300
      expect(pricing.finalSubtotalAfterOffers).toBe(270);
      expect(pricing.isFreeShippingUnlocked).toBe(true); // >= 150
      expect(pricing.shippingCost).toBe(0);
    });
  });
});
