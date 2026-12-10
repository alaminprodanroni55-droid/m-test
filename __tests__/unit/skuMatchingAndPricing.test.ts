// This suite exercises the SKU Matrix matching engine and pricing helpers in
// lib/cartCalculations.ts that the checkout critical path depends on:
// parseSpecsString(), findMatchingSKU(), getCatalogBasePrice(), the bundle/
// lookbook recalculation rules, and the milestone/wallet branches of
// calculateCartPricing().

import {
  findMatchingSKU,
  getCatalogBasePrice,
  parseSpecsString,
  calculateCartPricing,
  recalculateCartItems,
} from "@/lib/cartCalculations";
import type { CartItem, Product, ProductSKU } from "@/types/ecommerce";

const buildSku = (overrides: Partial<ProductSKU>): ProductSKU => ({
  skuCode: "SKU-TEST",
  color: "Black",
  specs: { size: "M" },
  price: 100,
  stock: 10,
  ...overrides,
});

describe("parseSpecsString()", () => {
  test("returns empty map and tokens for null/undefined/non-string input", () => {
    expect(parseSpecsString(null)).toEqual({ specsMap: {}, tokens: [] });
    expect(parseSpecsString(undefined)).toEqual({ specsMap: {}, tokens: [] });
    expect(parseSpecsString(123 as unknown as string)).toEqual({ specsMap: {}, tokens: [] });
  });

  test("parses key:value pairs and lowercases both sides", () => {
    const result = parseSpecsString("Size: M, Color: Black");
    expect(result.specsMap).toEqual({ size: "m", color: "black" });
    expect(result.tokens).toEqual(["m", "black"]);
  });

  test("supports slashes, pipes and semicolons as delimiters", () => {
    const result = parseSpecsString("Size: M / Material: Leather | Fit: Slim; Print: None");
    expect(result.specsMap).toEqual({
      size: "m",
      material: "leather",
      fit: "slim",
      print: "none",
    });
  });

  test("strips operational annotation brackets like Monogram and Gift Wrapped", () => {
    const result = parseSpecsString("Size: M, (Monogram: ABC), (Gift Wrapped: yes)");
    expect(result.specsMap).toEqual({ size: "m" });
    expect(result.tokens).toEqual(["m"]);
  });

  test("collects bare tokens without a key", () => {
    const result = parseSpecsString("Slim, Wool");
    expect(result.specsMap).toEqual({});
    expect(result.tokens).toEqual(["slim", "wool"]);
  });
});

describe("findMatchingSKU()", () => {
  const skus: ProductSKU[] = [
    buildSku({ skuCode: "SKU-B-M", color: "Black", specs: { size: "m" }, stock: 4 }),
    buildSku({ skuCode: "SKU-B-L", color: "Black", specs: { size: "l" }, stock: 0, price: 120 }),
    buildSku({ skuCode: "SKU-T-M", color: "Tan", specs: { size: "m" }, stock: 7 }),
  ];

  test("returns null when no SKUs are provided", () => {
    expect(findMatchingSKU(null, "Black", "M")).toBeNull();
    expect(findMatchingSKU([], "Black", "M")).toBeNull();
  });

  test("matches exactly on color and structured size specs", () => {
    const match = findMatchingSKU(skus, "black", "SIZE: M");
    expect(match?.skuCode).toBe("SKU-B-M");
  });

  test("matches color when using a bare size token", () => {
    const match = findMatchingSKU(skus, "Tan", "M");
    expect(match?.skuCode).toBe("SKU-T-M");
  });

  test("falls back to the first in-stock SKU of the color for quick-add flows", () => {
    const match = findMatchingSKU(skus, "Black", "XL");
    expect(match?.skuCode).toBe("SKU-B-M");
  });

  test("falls back to the first SKU entry when everything for the color is out of stock", () => {
    const allOutOfStock: ProductSKU[] = [buildSku({ stock: 0, price: 120 })];
    expect(findMatchingSKU(allOutOfStock, "Black", "L")?.color).toBe("Black");
  });

  test("returns null when no SKU matches the requested color", () => {
    expect(findMatchingSKU(skus, "Purple", "M")).toBeNull();
  });

  test("matches SKUs with no specs when catalog has no attribute requirement", () => {
    const plain: ProductSKU[] = [buildSku({ specs: {} })];
    expect(findMatchingSKU(plain, "Black", "Standard")?.color).toBe("Black");
  });
});

describe("getCatalogBasePrice()", () => {
  const baseProduct: Product = {
    id: 1,
    title: "Bespoke overshirt",
    category: "Apparel",
    price: 100,
    rating: 4.8,
    reviewsCount: 30,
    image: "/overshirt.jpg",
    variants: [{ color: "Black", image: "/black.jpg", price: 110, stock: 5 }],
  };

  const cartItem: CartItem = {
    cartItemId: "1-Black-Standard",
    id: 1,
    name: "Bespoke overshirt",
    price: 100,
    originalPrice: 100,
    quantity: 1,
    color: "Black",
    size: "Standard",
    image: "/black.jpg",
  };

  test("uses the JSON SKU matrix price when a SKU matches", () => {
    const product = {
      ...baseProduct,
      variants: [],
      skus: JSON.stringify([
        buildSku({ skuCode: "SKU-1", color: "Black", specs: { size: "m" }, price: 140, stock: 3 }),
      ]),
    };
    const price = getCatalogBasePrice(product as unknown as Product, { ...cartItem, size: "size: m" });
    expect(price).toBe(140);
  });

  test("uses the variant price for the item color when SKUs are absent", () => {
    expect(getCatalogBasePrice(baseProduct, cartItem)).toBe(110);
  });

  test("uses catalog price alone for non-SKU items — no hardcoded size surcharges", () => {
    expect(getCatalogBasePrice(baseProduct, { ...cartItem, size: "L" })).toBe(110);
    expect(getCatalogBasePrice(baseProduct, { ...cartItem, size: "XL" })).toBe(110);
    expect(getCatalogBasePrice(baseProduct, { ...cartItem, size: "Standard" })).toBe(110);
  });

  test("applies the MTM premium for bespoke fits from dynamic settings", () => {
    const price = getCatalogBasePrice(baseProduct, { ...cartItem, size: "Bespoke Fit: Chest 40" }, 15, 25);
    // 110 base + 25% of 110 = 137.5, rounded to 138
    expect(price).toBe(138);
  });

  test("does not apply the MTM premium when the product disallows MTM", () => {
    const restricted = { ...baseProduct, mtmAllowed: false };
    const price = getCatalogBasePrice(restricted, { ...cartItem, size: "Bespoke Fit: Chest 40" }, 15, 25);
    expect(price).toBe(110);
  });

  test("adds the monogram fee when the size string carries a monogram addon", () => {
    const price = getCatalogBasePrice(baseProduct, { ...cartItem, size: "Standard, (Monogram: AJK)" }, 25, 25);
    expect(price).toBe(135); // 110 + 25 monogram fee
  });

  test("does not add the monogram fee when the product disallows monogram", () => {
    const restricted = { ...baseProduct, monogramAllowed: false };
    const price = getCatalogBasePrice(restricted, { ...cartItem, size: "Standard, (Monogram: AJK)" }, 25, 25);
    expect(price).toBe(110);
  });
});

describe("calculateCartPricing() — milestone, shipping, and wallet paths", () => {
  const plainProducts: Product[] = [
    {
      id: 1,
      title: "Cashmere Scarf",
      category: "Apparel",
      price: 100,
      rating: 5,
      reviewsCount: 20,
      image: "/scarf.jpg",
      variants: [{ color: "Camel", image: "/scarf.jpg", price: 100, stock: 50 }],
    },
  ];

  const cart: CartItem[] = [
    {
      cartItemId: "1-Camel-Standard",
      id: 1,
      name: "Cashmere Scarf",
      price: 100,
      originalPrice: 100,
      quantity: 5,
      color: "Camel",
      size: "Standard",
      image: "/scarf.jpg",
    },
  ];

  test("unlocks Tier 2 milestone savings when the pre-milestone subtotal crosses the target", () => {
    const pricing = calculateCartPricing({
      cart,
      products: plainProducts,
      cartProgressBarConfig: JSON.stringify({ tier1: 150, tier2: 300, tier2Discount: 10 }),
      selectedRegionId: "zone-1",
      shippingZones: [{ id: "zone-1", regionName: "Domestic", taxRate: 10, shippingCharge: 15 }],
    });

    expect(pricing.tier2DiscountPct).toBe(10);
    expect(pricing.tier2Savings).toBe(50); // 10% of 500 pre-milestone subtotal
    expect(pricing.totalOfferSavings).toBe(50);
    expect(pricing.isFreeShippingUnlocked).toBe(true); // 450 >= 150
  });

  test("applies no Tier 2 savings below the milestone target", () => {
    const smallCart: CartItem[] = [{ ...cart[0], quantity: 1 }];
    const pricing = calculateCartPricing({
      cart: smallCart,
      products: plainProducts,
      cartProgressBarConfig: JSON.stringify({ tier1: 150, tier2: 300, tier2Discount: 10 }),
      selectedRegionId: "zone-1",
      shippingZones: [{ id: "zone-1", regionName: "Domestic", taxRate: 10, shippingCharge: 15 }],
    });

    expect(pricing.tier2Savings).toBe(0);
    expect(pricing.isFreeShippingUnlocked).toBe(false);
  });

  test("does not unlock milestone savings without a progress bar config", () => {
    const pricing = calculateCartPricing({ cart, products: plainProducts });
    expect(pricing.tier2Savings).toBe(0);
    expect(pricing.tier2DiscountPct).toBe(0);
    expect(pricing.isFreeShippingUnlocked).toBe(true); // 500 >= default tier1 150
  });

  test("falls back to default tax/shipping for an unlisted region and applies wallet deduction", () => {
    const pricing = calculateCartPricing({
      cart,
      products: plainProducts,
      selectedRegionId: "zone-unknown",
      shippingZones: [],
      useWalletCredits: true,
      userWalletBalance: 60,
    });

    expect(pricing.taxCost).toBe(25); // 5% of 500
    expect(pricing.shippingCost).toBe(0); // 500 >= default tier1 150
    expect(pricing.walletDeduction).toBe(60);
    expect(pricing.totalAmount).toBe(465); // 500 + 0 + 25 - 60
  });

  test("limits wallet deduction to the payable amount", () => {
    const richWallet = calculateCartPricing({
      cart,
      products: plainProducts,
      useWalletCredits: true,
      userWalletBalance: 1000,
    });
    // No region selected: no tax/shipping; payable 500 < wallet 1000
    expect(richWallet.walletDeduction).toBe(500);
    expect(richWallet.totalAmount).toBe(0);
  });

  test("ignores wallet credits when not enabled", () => {
    const pricing = calculateCartPricing({
      cart,
      products: plainProducts,
      useWalletCredits: false,
      userWalletBalance: 1000,
    });
    expect(pricing.walletDeduction).toBe(0);
    expect(pricing.totalAmount).toBe(500);
  });
});

describe("recalculateCartItems() — lookbook and missing product rules", () => {
  const lookProduct: Product = {
    id: 1,
    title: "Look Anchor",
    category: "Apparel",
    price: 200,
    rating: 4.9,
    reviewsCount: 10,
    image: "/anchor.jpg",
    variants: [],
    mixAndMatchConfig: {
      enabled: true,
      lookTitle: "Heritage Look",
      lookQuote: "Timeless",
      modelImage: "/model.jpg",
      itemIds: [2],
      discountPercent: 15,
    },
  };
  const lookCompanion: Product = {
    id: 2,
    title: "Look Companion",
    category: "Apparel",
    price: 100,
    rating: 4.7,
    reviewsCount: 5,
    image: "/companion.jpg",
    variants: [],
  };

  const lookItem = (id: number): CartItem => ({
    cartItemId: `${id}-Default-Standard`,
    id,
    name: `Item ${id}`,
    price: id === 1 ? 200 : 100,
    originalPrice: id === 1 ? 200 : 100,
    quantity: 1,
    color: "Default",
    size: "Standard",
    image: "",
    promoType: "lookbook",
  });

  test("applies the lookbook discount to all completed set members", () => {
    const recalculated = recalculateCartItems([lookItem(1), lookItem(2)], [lookProduct, lookCompanion]);
    expect(recalculated[0].price).toBe(170); // 15% off 200
    expect(recalculated[1].price).toBe(85); // 15% off 100
  });

  test("prices lookbook items at catalog base when the set is incomplete", () => {
    const recalculated = recalculateCartItems([lookItem(1)], [lookProduct, lookCompanion]);
    expect(recalculated[0].price).toBe(200);
  });

  test("passes through unknown products untouched", () => {
    const orphan: CartItem = { ...lookItem(42), price: 55 };
    const recalculated = recalculateCartItems([orphan], [lookProduct]);
    expect(recalculated[0]).toBe(orphan);
  });

  test("returns an empty array for an empty cart", () => {
    expect(recalculateCartItems([], [lookProduct])).toEqual([]);
  });
});
