// lib/cartCalculations.ts
import type { CartItem, Product, Variant, ProductSKU } from "@/types/ecommerce";
export interface CartPricingOptions {
  cart: CartItem[];
  products: Product[];
  cartProgressBarConfig?: string | null;
  selectedRegionId?: string;
  shippingZones?: Array<{ id: string; regionName: string; taxRate: number; shippingCharge: number }>;
  appliedDiscount?: number;
  useWalletCredits?: boolean;
  userWalletBalance?: number;
  monogramFee?: number;
  mtmPercent?: number;
}

export interface PricingSummaryResult {
  originalGrossTotal: number;
  bundleSavings: number;
  stylingSavings: number;
  tier2Savings: number;
  tier2DiscountPct: number;
  totalOfferSavings: number;
  finalSubtotalAfterOffers: number;
  taxCost: number;
  shippingCost: number;
  walletDeduction: number;
  totalAmount: number;
  isFreeShippingUnlocked: boolean;
}

/**
 * Safely parses and validates if bundle discounts are explicitly enabled by admin.
 * Accepts both Prisma database entities and frontend Product models.
 */
export function getProductBundleConfig(product?: { bundleConfig?: unknown } | null): {
  enabled: boolean;
  duoDiscount: number;
  trioDiscount: number;
} {
  if (!product || !product.bundleConfig) {
    return { enabled: false, duoDiscount: 0, trioDiscount: 0 };
  }

  try {
    const config = typeof product.bundleConfig === "string"
      ? JSON.parse(product.bundleConfig)
      : (product.bundleConfig as Record<string, unknown>);

    const duo = Number((config as { duoDiscount?: unknown })?.duoDiscount) || 0;
    const trio = Number((config as { trioDiscount?: unknown })?.trioDiscount) || 0;
    const enabled = duo > 0 || trio > 0;

    return { enabled, duoDiscount: duo, trioDiscount: trio };
  } catch {
    return { enabled: false, duoDiscount: 0, trioDiscount: 0 };
  }
}

/**
 * Resolves the genuine catalog retail price of an item including bespoke customizations
 */
export function getCatalogBasePrice(
  product: Product,
  item: CartItem,
  monogramFee: number = 15,
  mtmPercent: number = 25
): number {
  let basePrice = Number(product.price) || 0;

  // 1. Check SKU Matrix price using authoritative matching engine
  if (product.skus) {
    const skusList: ProductSKU[] = typeof product.skus === "string"
      ? JSON.parse(product.skus)
      : (product.skus as unknown as ProductSKU[]);

    const matchedSku = findMatchingSKU(skusList, item.color || "default", item.size || "standard");
    if (matchedSku && Number(matchedSku.price) > 0) {
      basePrice = Number(matchedSku.price);
    }
  }

  // 2. Check Variant specific price
  else if (product.variants) {
    const variantsList: Variant[] = typeof product.variants === "string"
      ? JSON.parse(product.variants)
      : (product.variants as unknown as Variant[]);

    if (Array.isArray(variantsList)) {
      const targetColor = (item.color || "default").trim().toLowerCase();
      const matchedVariant = variantsList.find(
        (v) => (v.color || "default").trim().toLowerCase() === targetColor
      );

      if (matchedVariant && Number(matchedVariant.price) > 0) {
        basePrice = Number(matchedVariant.price);
      }
    }
  }

  // 3. Resolve Bespoke MTM & Monogram Addon Pricing dynamically from settings
  const rawSizeStr = (item.size || "").toLowerCase();
  if (rawSizeStr.includes("bespoke fit:") && product.mtmAllowed !== false) {
    basePrice += Math.round(basePrice * (mtmPercent / 100));
  }
  if (rawSizeStr.includes("monogram:") && product.monogramAllowed !== false) {
    basePrice += monogramFee;
  }

  return basePrice;
}

/**
 * Recalculates cart item prices dynamically.
 * Progressive tiers: 3+ items = Trio Discount, 2 items = Duo Discount, 1 item = Regular Retail Price.
 */
export function recalculateCartItems(
  rawCart: CartItem[],
  products: Product[],
  monogramFee: number = 15,
  mtmPercent: number = 25
): CartItem[] {
  if (!rawCart || rawCart.length === 0) return [];

  // Count items eligible for volume bundles (exclude lookbook items from bundle count)
  const bundleProductQtyMap: Record<number, number> = {};
  rawCart.forEach((item) => {
    if (item.promoType === "bundle" || item.promoType === "standard" || !item.promoType) {
      bundleProductQtyMap[item.id] = (bundleProductQtyMap[item.id] || 0) + item.quantity;
    }
  });

  // Evaluate complete lookbook sets (only consider lookbook or standard items)
  const completedLookDiscounts = new Map<number, number>();
  products.forEach((prod) => {
    let mam = prod.mixAndMatchConfig;
    if (!mam) return;
    if (typeof mam === "string") {
      try { mam = JSON.parse(mam); } catch { return; }
    }
    if (mam && mam.enabled && Array.isArray(mam.itemIds) && mam.itemIds.length > 0) {
      const allLookIds = [prod.id, ...mam.itemIds];
      const isLookComplete = allLookIds.every((id) =>
        rawCart.some((item) => item.id === id && item.promoType !== "bundle")
      );

      if (isLookComplete) {
        const lookDiscount = Number(mam.discountPercent) || 0;
        allLookIds.forEach((id) => {
          const current = completedLookDiscounts.get(id) || 0;
          if (lookDiscount > current) {
            completedLookDiscounts.set(id, lookDiscount);
          }
        });
      }
    }
  });

  return rawCart.map((item) => {
    const prod = products.find((p) => p.id === item.id);
    if (!prod) return item;

    const catalogBasePrice = getCatalogBasePrice(prod, item, monogramFee, mtmPercent);

    // Rule A: Bundle Builder items strictly receive bundle discounts
    if (item.promoType === "bundle") {
      const bundleConfig = getProductBundleConfig(prod);
      const totalBundleQty = bundleProductQtyMap[item.id] || item.quantity || 0;

      let bundleDiscPct = 0;
      if (bundleConfig.enabled) {
        if (totalBundleQty >= 3 && bundleConfig.trioDiscount > 0) {
          bundleDiscPct = bundleConfig.trioDiscount;
        } else if (totalBundleQty === 2 && bundleConfig.duoDiscount > 0) {
          bundleDiscPct = bundleConfig.duoDiscount;
        }
      }

      const calculatedPrice = bundleDiscPct > 0
        ? Math.round(catalogBasePrice * (1 - bundleDiscPct / 100))
        : catalogBasePrice;

      return {
        ...item,
        price: calculatedPrice,
        originalPrice: catalogBasePrice,
      };
    }

    // Rule B: Lookbook items strictly receive lookbook discounts
    if (item.promoType === "lookbook") {
      const stylingDiscPct = completedLookDiscounts.get(item.id) || 0;

      const calculatedPrice = stylingDiscPct > 0
        ? Math.round(catalogBasePrice * (1 - stylingDiscPct / 100))
        : catalogBasePrice;

      return {
        ...item,
        price: calculatedPrice,
        originalPrice: catalogBasePrice,
      };
    }

    // Rule C: Standard items default to standard base price
    return {
      ...item,
      price: catalogBasePrice,
      originalPrice: catalogBasePrice,
    };
  });
}

/**
 * Calculates complete order pricing, progressive savings, and taxes
 */
export function calculateCartPricing({
  cart,
  products,
  cartProgressBarConfig,
  selectedRegionId,
  shippingZones = [],
  appliedDiscount = 0,
  useWalletCredits = false,
  userWalletBalance = 0,
  monogramFee = 15,
  mtmPercent = 25,
}: CartPricingOptions): PricingSummaryResult {
  let originalGrossTotal = 0;
  let bundleSavings = 0;
  let stylingSavings = 0;

  const prodQtyMap: Record<number, number> = {};
  cart.forEach((item) => {
    prodQtyMap[item.id] = (prodQtyMap[item.id] || 0) + item.quantity;
  });

  const completedLookDiscounts = new Map<number, number>();
  products.forEach((prod) => {
    let mam = prod.mixAndMatchConfig;
    if (!mam) return;
    if (typeof mam === "string") {
      try { mam = JSON.parse(mam); } catch { return; }
    }
    if (mam && mam.enabled && Array.isArray(mam.itemIds) && mam.itemIds.length > 0) {
      const allLookIds = [prod.id, ...mam.itemIds];
      const isLookComplete = allLookIds.every((id) => cart.some((item) => item.id === id));
      if (isLookComplete) {
        const lookDiscount = Number(mam.discountPercent) || 0;
        allLookIds.forEach((id) => {
          const current = completedLookDiscounts.get(id) || 0;
          if (lookDiscount > current) {
            completedLookDiscounts.set(id, lookDiscount);
          }
        });
      }
    }
  });

  cart.forEach((item) => {
    const prod = products.find((p) => p.id === item.id);
    const catalogBasePrice = prod
      ? getCatalogBasePrice(prod, item, monogramFee, mtmPercent)
      : (item.originalPrice || item.price);
    const itemGrossTotal = catalogBasePrice * item.quantity;
    originalGrossTotal += itemGrossTotal;

    if (!prod) return;

    const bundleConfig = getProductBundleConfig(prod);
    const totalQty = prodQtyMap[item.id] || 0;

    let bundleDiscPct = 0;
    if (bundleConfig.enabled) {
      if (totalQty >= 3 && bundleConfig.trioDiscount > 0) {
        bundleDiscPct = bundleConfig.trioDiscount;
      } else if (totalQty === 2 && bundleConfig.duoDiscount > 0) {
        bundleDiscPct = bundleConfig.duoDiscount;
      }
    }

    const stylingDiscPct = completedLookDiscounts.get(item.id) || 0;

    // Isolate promotional savings ledger without cross-contamination
    if (item.promoType === "bundle") {
      if (bundleDiscPct > 0) {
        bundleSavings += Math.round(itemGrossTotal * (bundleDiscPct / 100));
      }
    } else if (item.promoType === "lookbook") {
      if (stylingDiscPct > 0) {
        stylingSavings += Math.round(itemGrossTotal * (stylingDiscPct / 100));
      }
    } else {
      if (bundleDiscPct > 0) {
        bundleSavings += Math.round(itemGrossTotal * (bundleDiscPct / 100));
      } else if (stylingDiscPct > 0) {
        stylingSavings += Math.round(itemGrossTotal * (stylingDiscPct / 100));
      }
    }
  });

  // Milestone gamification
  let tier1Target = 150;
  let tier2Savings = 0;
  let tier2DiscountPct = 0;

  if (cartProgressBarConfig) {
    try {
      const parsed = typeof cartProgressBarConfig === "string"
        ? JSON.parse(cartProgressBarConfig)
        : cartProgressBarConfig;
      const clampTier = (raw: unknown, fallback: number) => {
        const n = Number(raw);
        return Number.isFinite(n) && n > 0 ? n : fallback;
      };
      tier1Target = clampTier(parsed.tier1, 150);
      const tier2Target = clampTier(parsed.tier2, 300);
      tier2DiscountPct = Math.min(100, Math.max(0, Number(parsed.tier2Discount) || 0));

      const subtotalBeforeMilestone = originalGrossTotal - bundleSavings - stylingSavings;
      if (subtotalBeforeMilestone >= tier2Target && tier2DiscountPct > 0) {
        tier2Savings = Math.round(subtotalBeforeMilestone * (tier2DiscountPct / 100));
      }
    } catch (error) {
      console.warn("[cartCalculations] Error parsing progress bar config:", error);
    }
  }

  const totalOfferSavings = bundleSavings + stylingSavings + tier2Savings;
  const finalSubtotalAfterOffers = Math.max(0, originalGrossTotal - totalOfferSavings);

  const activeZone = shippingZones.find((z) => z.id === selectedRegionId) || {
    taxRate: selectedRegionId ? 5 : 0,
    shippingCharge: selectedRegionId ? 12 : 0,
  };

  const payableBeforeTaxes = Math.max(0, finalSubtotalAfterOffers - appliedDiscount);
  const shippingCost = selectedRegionId && payableBeforeTaxes >= tier1Target ? 0 : activeZone.shippingCharge;
  const taxCost = Math.round(payableBeforeTaxes * (activeZone.taxRate / 100));

  const grossPayableBeforeWallet = payableBeforeTaxes + shippingCost + taxCost;
  const walletDeduction = useWalletCredits
    ? Math.min(userWalletBalance, grossPayableBeforeWallet)
    : 0;

  const totalAmount = Math.max(0, grossPayableBeforeWallet - walletDeduction);

  return {
    originalGrossTotal,
    bundleSavings,
    stylingSavings,
    tier2Savings,
    tier2DiscountPct,
    totalOfferSavings,
    finalSubtotalAfterOffers,
    taxCost,
    shippingCost,
    walletDeduction,
    totalAmount,
    isFreeShippingUnlocked: payableBeforeTaxes >= tier1Target,
  };
}
/**
 * Resolves whether a cart can proceed to checkout: every row must map to a
 * live catalog product with sufficient stock. A product that vanished from
 * the catalog also blocks checkout — the server would reject it anyway.
 */
export function hasCartStockIssues(
  cart: CartItem[],
  products: Product[]
): boolean {
  return cart.some((item) => {
    const prod = products.find((p) => p.id === item.id);
    if (!prod) return true;

    let stock: number | null = null;
    if (prod.skus && Array.isArray(prod.skus) && prod.skus.length > 0) {
      const matched = findMatchingSKU(prod.skus, item.color, item.size);
      if (matched && typeof matched.stock === "number") {
        stock = matched.stock;
      }
    } else if (prod.variants) {
      const v = (prod.variants as unknown as { color?: string; stock?: number | string }[]).find(
        (x) => (x.color || "").toLowerCase() === (item.color || "").toLowerCase()
      );
      if (v && typeof v.stock === "number") stock = v.stock;
    }

    return stock !== null && (stock <= 0 || item.quantity > stock);
  });
}

const numericStock = (raw: number | string | undefined | null): number | null => {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (raw === undefined || raw === null || raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

/**
 * Whether a product can be added to the cart at all: true when stock data is
 * missing (untracked) or at least one SKU/variant holds stock; false only
 * when tracked stock exists and is entirely zero.
 */
export function isProductOrderable(product: Product): boolean {
  const skus = Array.isArray(product.skus) ? product.skus : [];
  if (skus.length > 0) {
    const stocks = skus
      .map((s) => numericStock(s.stock))
      .filter((n): n is number => n !== null);
    if (stocks.length > 0) return stocks.some((n) => n > 0);
  }

  const variants = Array.isArray(product.variants) ? product.variants : [];
  if (variants.length > 0) {
    const stocks = variants
      .map((v) => numericStock(v.stock))
      .filter((n): n is number => n !== null);
    if (stocks.length > 0) return stocks.some((n) => n > 0);
  }

  return true;
}

/**
 * Sanitizes and parses multi-attribute specifications string into a structured key-value map.
 * Strips out operational annotations like (Gift Wrapped: ...), (Monogram: ...), (Bespoke Fit: ...).
 * Supports any delimiter: commas, slashes, pipes, or semicolons.
 */
export function parseSpecsString(rawSpecs: string | undefined | null): {
  specsMap: Record<string, string>;
  tokens: string[];
} {
  if (!rawSpecs || typeof rawSpecs !== "string") {
    return { specsMap: {}, tokens: [] };
  }

  // Clean out non-spec customization brackets
  const cleanSpecs = rawSpecs
    .replace(/\((?:Gift Wrapped|Card Note|Monogram|Bespoke Fit)[^)]*\)/gi, "")
    .trim();

  const specsMap: Record<string, string> = {};
  const tokens: string[] = [];

  // Split by comma, slash, pipe, or semicolon
  const parts = cleanSpecs.split(/[,/|;]/).map((p) => p.trim()).filter(Boolean);

  parts.forEach((part) => {
    if (part.includes(":")) {
      const [key, ...vals] = part.split(":");
      const specKey = key.trim().toLowerCase();
      const specVal = vals.join(":").trim().toLowerCase();
      if (specKey && specVal) {
        specsMap[specKey] = specVal;
        tokens.push(specVal);
      }
    } else {
      const lower = part.toLowerCase();
      tokens.push(lower);
    }
  });

  return { specsMap, tokens };
}

/**
 * Universal Authoritative SKU Matrix Matcher
 * Resolves the exact SKU entry regardless of how specifications are delimited or ordered.
 * Supports exact matching and resilient fallback matching for quick-add buttons.
 */
export function findMatchingSKU(
  skus: ProductSKU[] | undefined | null,
  targetColor: string,
  targetSizeOrSpecs: string
): ProductSKU | null {
  if (!skus || !Array.isArray(skus) || skus.length === 0) return null;

  const cleanColor = (targetColor || "default").trim().toLowerCase();
  const { specsMap, tokens } = parseSpecsString(targetSizeOrSpecs);
  const hasStructuredSpecs = Object.keys(specsMap).length > 0;

  // 1. First Pass: Exact attribute match across all specifications
  const exactMatch = skus.find((sku) => {
    const skuColor = (sku.color || "default").trim().toLowerCase();
    if (skuColor !== "default" && cleanColor !== "default" && skuColor !== cleanColor) {
      return false;
    }

    if (!sku.specs || Object.keys(sku.specs).length === 0) {
      return true;
    }

    return Object.entries(sku.specs).every(([specKey, specVal]) => {
      const sKey = specKey.trim().toLowerCase();
      const sVal = String(specVal).trim().toLowerCase();

      if (hasStructuredSpecs && specsMap[sKey] !== undefined) {
        return specsMap[sKey] === sVal;
      }

      if (tokens.length > 0) {
        if (tokens.length === 1 && sKey.includes("size")) {
          return tokens[0] === sVal;
        }
        return tokens.includes(sVal);
      }

      return false;
    });
  });

  if (exactMatch) return exactMatch;

  // 2. Second Pass: Resilient matching for quick-add buttons (ProductCard, DealOfDay, etc.)
  // When only partial specs (like just "S" or "Standard") are passed for multi-attribute products
  const skusForColor = skus.filter((sku) => {
    const skuColor = (sku.color || "default").trim().toLowerCase();
    return skuColor === "default" || cleanColor === "default" || skuColor === cleanColor;
  });

  if (skusForColor.length > 0) {
    // 2a. Find SKU matching provided tokens (e.g. Size "S") that has active inventory
    if (tokens.length > 0 && tokens[0] !== "standard") {
      const inStockMatch = skusForColor.find((sku) => {
        if (!sku.specs) return false;
        const matchesToken = Object.values(sku.specs).some((val) =>
          tokens.includes(String(val).trim().toLowerCase())
        );
        return matchesToken && Number(sku.stock) > 0;
      });
      if (inStockMatch) return inStockMatch;

      const anyTokenMatch = skusForColor.find((sku) => {
        if (!sku.specs) return false;
        return Object.values(sku.specs).some((val) =>
          tokens.includes(String(val).trim().toLowerCase())
        );
      });
      if (anyTokenMatch) return anyTokenMatch;
    }

    // 2b. Prefer the first in-stock SKU for this color
    const firstInStock = skusForColor.find((sku) => Number(sku.stock) > 0);
    if (firstInStock) return firstInStock;

    // 2c. Fallback to the first SKU entry for this color
    return skusForColor[0];
  }

  return null;
}
