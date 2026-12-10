// lib/orderValidation.ts

import { prisma } from "@/lib/prisma";
import type { Variant, ProductSKU, Product, CartItem } from "@/types/ecommerce";
import type { Coupon as PrismaCoupon } from "@prisma/client";
import { DEMO_SHIPPING_ZONES } from "@/lib/demoData";
import { findMatchingSKU, calculateCartPricing, getCatalogBasePrice } from "@/lib/cartCalculations";

export interface ClientCartItemInput {
  id: number;
  quantity: number;
  color?: string;
  size?: string;
  customPrice?: number;
}

export interface OrderValidationInput {
  items: ClientCartItemInput[];
  couponCode?: string | null;
  regionId?: string | null;
  walletCreditsUsed?: number;
  userEmail?: string;
}

export interface ClientCartItemInput {
  id: number;
  quantity: number;
  color?: string;
  size?: string;
  customPrice?: number;
  promoType?: "bundle" | "lookbook" | "standard";
  isFreeGift?: boolean;
}

export interface OrderValidationInput {
  items: ClientCartItemInput[];
  couponCode?: string | null;
  regionId?: string | null;
  walletCreditsUsed?: number;
  userEmail?: string;
}

export interface ValidatedOrderResult {
  isValid: boolean;
  errorMessage?: string;
  verifiedSubtotal: number;
  discountAmount: number;
  bundleSavings: number;
  stylingSavings: number;
  tier2Savings: number;
  couponDiscount: number;
  shippingCost: number;
  taxCost: number;
  walletDeduction: number;
  verifiedTotal: number;
  verifiedItemsList: {
    id: number;
    title: string;
    color: string;
    size: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    image: string;
    sku?: string | null;
    isFreeGift?: boolean;
  }[];
  appliedCoupon?: PrismaCoupon | null;
}

interface ProgressBarConfigParsed {
  tier1?: number;
  tier2?: number;
  tier2Discount?: number;
  tier3?: number;
  giftProductId?: string | number | null;
}

export async function validateAndCalculateOrder(
  input: OrderValidationInput
): Promise<ValidatedOrderResult> {
  const { items, couponCode, regionId, walletCreditsUsed = 0, userEmail } = input;

  if (!items || items.length === 0) {
    return {
      isValid: false,
      errorMessage: "Order contains no items.",
      verifiedSubtotal: 0,
      discountAmount: 0,
      bundleSavings: 0,
      stylingSavings: 0,
      tier2Savings: 0,
      couponDiscount: 0,
      shippingCost: 0,
      taxCost: 0,
      walletDeduction: 0,
      verifiedTotal: 0,
      verifiedItemsList: [],
    };
  }

  // 1. Fetch catalog products and global store settings
  const productIds = Array.from(new Set(items.map((i) => Number(i.id)).filter((id) => !isNaN(id))));
  const [dbProducts, storeSetting] = await Promise.all([
    prisma.product.findMany({ where: { id: { in: productIds } } }),
    prisma.storeSetting.findUnique({ where: { id: "store-config-default" } }),
  ]);

  const verifiedItemsList: ValidatedOrderResult["verifiedItemsList"] = [];
  const cleanCartForPricing: CartItem[] = [];

  const activeMonogramFee = Number(storeSetting?.monogramFee ?? 15);
  const activeMtmPercent = Number(storeSetting?.mtmPercent ?? 25);

  // 2. Validate stock and build normalized cart items
  for (const clientItem of items) {
    // Skip free gift in stock decrement loop; it will be verified via milestone
    if (clientItem.isFreeGift) continue;

    const dbProduct = dbProducts.find((p) => p.id === Number(clientItem.id));
    if (!dbProduct) {
      return {
        isValid: false,
        errorMessage: `Product with ID #${clientItem.id} is no longer available.`,
        verifiedSubtotal: 0,
        discountAmount: 0,
        bundleSavings: 0,
        stylingSavings: 0,
        tier2Savings: 0,
        couponDiscount: 0,
        shippingCost: 0,
        taxCost: 0,
        walletDeduction: 0,
        verifiedTotal: 0,
        verifiedItemsList: [],
      };
    }

    const qty = Math.max(1, Number(clientItem.quantity) || 1);
    let availableInventory = 35;
    let hasSkuMatched = false;

    // Verify stock against SKU matrix first
    if (dbProduct.skus) {
      const skusList: ProductSKU[] = typeof dbProduct.skus === "string"
        ? JSON.parse(dbProduct.skus)
        : (dbProduct.skus as unknown as ProductSKU[]);

      if (Array.isArray(skusList) && skusList.length > 0) {
        const matchedSku = findMatchingSKU(skusList, clientItem.color || "default", clientItem.size || "standard");
        if (matchedSku && typeof matchedSku.stock === "number") {
          availableInventory = matchedSku.stock;
          hasSkuMatched = true;
        }
      }
    }

    // Fallback to variant stock
    if (!hasSkuMatched && dbProduct.variants) {
      const vList: Variant[] = typeof dbProduct.variants === "string"
        ? JSON.parse(dbProduct.variants)
        : (dbProduct.variants as unknown as Variant[]);

      if (Array.isArray(vList)) {
        const vMatch = vList.find(
          (v) => (v.color || "").toLowerCase() === (clientItem.color || "default").toLowerCase()
        );
        if (vMatch && typeof vMatch.stock === "number") {
          availableInventory = vMatch.stock;
        }
      }
    }

    if (availableInventory < qty) {
      return {
        isValid: false,
        errorMessage: availableInventory <= 0
          ? `"${dbProduct.title}" (${clientItem.color || "Default"}) is currently out of stock.`
          : `Only ${availableInventory} units available for "${dbProduct.title}".`,
        verifiedSubtotal: 0,
        discountAmount: 0,
        bundleSavings: 0,
        stylingSavings: 0,
        tier2Savings: 0,
        couponDiscount: 0,
        shippingCost: 0,
        taxCost: 0,
        walletDeduction: 0,
        verifiedTotal: 0,
        verifiedItemsList: [],
      };
    }

    // Build CartItem structure for shared calculation engine
    const itemColor = clientItem.color || "Default";
    const itemSize = clientItem.size || "Standard";

    let resolvedImage = dbProduct.image;
    if (dbProduct.variants) {
      const parsedVariants = typeof dbProduct.variants === "string"
        ? JSON.parse(dbProduct.variants)
        : dbProduct.variants;
      if (Array.isArray(parsedVariants)) {
        const vMatch = parsedVariants.find(
          (v: { color?: string; image?: string }) => (v.color || "").trim().toLowerCase() === itemColor.trim().toLowerCase()
        );
        if (vMatch?.image) resolvedImage = vMatch.image;
      }
    }

    const cartItemPayload = {
      cartItemId: `${dbProduct.id}-${itemColor}-${itemSize}-${clientItem.promoType || "standard"}`,
      id: dbProduct.id,
      name: dbProduct.title,
      price: dbProduct.price,
      originalPrice: dbProduct.price,
      image: resolvedImage,
      color: itemColor,
      size: itemSize,
      quantity: qty,
      promoType: clientItem.promoType || "standard",
    };

    cleanCartForPricing.push(cartItemPayload);
  }

  // 3. Resolve shipping zone configuration
  let taxRate = 5.0;
  let shippingCharge = 12.0;

  if (regionId) {
    let dbZone = await prisma.shippingZone.findUnique({ where: { id: regionId } });
    if (!dbZone) {
      dbZone = await prisma.shippingZone.findFirst({
        where: { regionName: { equals: regionId, mode: "insensitive" } },
      });
    }
    if (!dbZone) {
      const fallback = DEMO_SHIPPING_ZONES.find(
        (z) => z.id === regionId || z.regionName.toLowerCase() === regionId.toLowerCase()
      );
      if (fallback) dbZone = fallback as unknown as NonNullable<typeof dbZone>;
    }
    if (dbZone) {
      taxRate = dbZone.taxRate;
      shippingCharge = dbZone.shippingCharge;
    }
  }

  // 4. Validate promo coupon code
  let couponDiscount = 0;
  let appliedCoupon: PrismaCoupon | null = null;

  if (couponCode && couponCode.trim()) {
    const cleanCode = couponCode.trim().toUpperCase();
    const dbCoupon = await prisma.coupon.findUnique({ where: { code: cleanCode } });

    if (dbCoupon) {
      if (userEmail && userEmail.trim()) {
        const priorOrder = await prisma.order.findFirst({
          where: {
            email: { equals: userEmail.trim().toLowerCase(), mode: "insensitive" },
            couponCode: { equals: cleanCode, mode: "insensitive" },
            status: { notIn: ["Cancelled", "Refunded"] },
          },
        });
        if (priorOrder) {
          return {
            isValid: false,
            errorMessage: `Promo code "${cleanCode}" has already been redeemed for this account.`,
            verifiedSubtotal: 0,
            discountAmount: 0,
            bundleSavings: 0,
            stylingSavings: 0,
            tier2Savings: 0,
            couponDiscount: 0,
            shippingCost: 0,
            taxCost: 0,
            walletDeduction: 0,
            verifiedTotal: 0,
            verifiedItemsList: [],
          };
        }
      }
      appliedCoupon = dbCoupon;
    }
  }

  // 5. Fetch user wallet balance if applicable
  let dbUserBalance = 0;
  if (walletCreditsUsed > 0 && userEmail) {
    const userRecord = await prisma.user.findFirst({
      where: { email: { equals: userEmail.trim().toLowerCase(), mode: "insensitive" } },
    });
    if (userRecord && userRecord.balance > 0) {
      dbUserBalance = userRecord.balance;
    }
  }

  // 6. Normalize progress bar config to a valid JSON string or null for CartPricingOptions
  const normalizedProgressBarConfig = storeSetting?.cartProgressBarConfig
    ? typeof storeSetting.cartProgressBarConfig === "string"
      ? storeSetting.cartProgressBarConfig
      : JSON.stringify(storeSetting.cartProgressBarConfig)
    : null;

  // Execute identical calculation engine using normalized types
  const pricing = calculateCartPricing({
    cart: cleanCartForPricing,
    products: dbProducts as unknown as Product[],
    cartProgressBarConfig: normalizedProgressBarConfig,
    selectedRegionId: regionId || undefined,
    shippingZones: [{ id: regionId || "zone", regionName: "Active Zone", taxRate, shippingCharge }],
    appliedDiscount: 0,
    useWalletCredits: walletCreditsUsed > 0,
    userWalletBalance: dbUserBalance,
    monogramFee: activeMonogramFee,
    mtmPercent: activeMtmPercent,
  });

  // Evaluate coupon on net subtotal after offers
  if (appliedCoupon && pricing.finalSubtotalAfterOffers >= appliedCoupon.minSubtotal) {
    if (appliedCoupon.discountType === "percentage") {
      couponDiscount = Math.round(pricing.finalSubtotalAfterOffers * (appliedCoupon.value / 100));
    } else {
      couponDiscount = appliedCoupon.value;
    }
    couponDiscount = Math.min(couponDiscount, pricing.finalSubtotalAfterOffers);
  }

  const totalDiscountAmount = pricing.totalOfferSavings + couponDiscount;
  const payableAfterAllDiscounts = Math.max(0, pricing.originalGrossTotal - totalDiscountAmount);

  // Parse progress bar for free shipping and Tier 3 Free Gift threshold
  let tier1Target = 150;
  let tier3Target = 500;
  let giftProductId: number | null = null;

  if (storeSetting?.cartProgressBarConfig) {
    try {
      const pb: ProgressBarConfigParsed = typeof storeSetting.cartProgressBarConfig === "string"
        ? JSON.parse(storeSetting.cartProgressBarConfig)
        : (storeSetting.cartProgressBarConfig as unknown as ProgressBarConfigParsed);
      tier1Target = Number(pb.tier1) || 150;
      tier3Target = Number(pb.tier3) || 500;
      giftProductId = pb.giftProductId ? Number(pb.giftProductId) : null;
    } catch {}
  }

  const finalShippingCost = regionId && payableAfterAllDiscounts >= tier1Target ? 0 : (regionId ? shippingCharge : 0);
  const finalTaxCost = Math.round(payableAfterAllDiscounts * (taxRate / 100));
  const grossPayable = payableAfterAllDiscounts + finalShippingCost + finalTaxCost;
  const finalWalletDeduction = walletCreditsUsed > 0 ? Math.min(dbUserBalance, walletCreditsUsed, grossPayable) : 0;
  const finalOrderTotal = Math.max(0, grossPayable - finalWalletDeduction);

  // 7. Populate verified regular items with accurate unit prices
  for (const cItem of cleanCartForPricing) {
    const prod = dbProducts.find((p) => p.id === cItem.id)!;
    const basePrice = getCatalogBasePrice(prod as unknown as Product, cItem, activeMonogramFee, activeMtmPercent);

    verifiedItemsList.push({
      id: prod.id,
      title: prod.title,
      color: cItem.color,
      size: cItem.size,
      quantity: cItem.quantity,
      unitPrice: basePrice,
      totalPrice: basePrice * cItem.quantity,
      image: cItem.image,
      sku: prod.sku,
      isFreeGift: false,
    });
  }

  // 8. Add unlocked Tier 3 Free Gift item to order snapshot
  if (giftProductId && pricing.originalGrossTotal >= tier3Target) {
    type DbProduct = (typeof dbProducts)[number];
    let giftProd: DbProduct | null = dbProducts.find((p) => p.id === giftProductId) ?? null;
    if (!giftProd) {
      giftProd = await prisma.product.findUnique({ where: { id: giftProductId } }) as unknown as DbProduct | null;
    }
    if (giftProd) {
      verifiedItemsList.push({
        id: giftProd.id,
        title: giftProd.title,
        color: "Gift Edition",
        size: "Standard",
        quantity: 1,
        unitPrice: 0,
        totalPrice: 0,
        image: giftProd.image,
        sku: giftProd.sku || null,
        isFreeGift: true,
      });
    }
  }

  return {
    isValid: true,
    verifiedSubtotal: pricing.originalGrossTotal,
    discountAmount: totalDiscountAmount,
    bundleSavings: pricing.bundleSavings,
    stylingSavings: pricing.stylingSavings,
    tier2Savings: pricing.tier2Savings,
    couponDiscount,
    shippingCost: finalShippingCost,
    taxCost: finalTaxCost,
    walletDeduction: finalWalletDeduction,
    verifiedTotal: finalOrderTotal,
    verifiedItemsList,
    appliedCoupon,
  };
}
