// lib/productSerializer.ts
// Provides serialization and deserialization utilities for product data
// between Prisma database models and the application's TypeScript types.
// Handles JSON field parsing and stringification with type safety and
// fallback values for missing or invalid data.

import type { Product as PrismaProduct } from "@prisma/client";
import { Prisma } from "@prisma/client";
import type { LocalizedTranslations } from "@/lib/i18n-content";

import type {
  Product,
  Variant,
  ProductAttribute,
  ProductSKU,
  RichDetailBlock,
  BundleDiscountConfig,
  MixAndMatchConfig,
  BnplConfig,
  PassportConfig,
  SourcingStage,
  OutletStockItem,
  FbtConfig,
  TrustBadgeItem
} from "@/types/ecommerce";

// Safely parses JSON data with a fallback value.
function ensureJSON<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value === "object") return value as T;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

// Converts a value to a Prisma-compatible JSON input value.
function toJsonValue(
  value: unknown
): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined {
  if (value === undefined) return undefined;
  if (value === null) return Prisma.JsonNull;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as Prisma.InputJsonValue;
    } catch {
      return value;
    }
  }
  return value as Prisma.InputJsonValue;
}

// Converts a single Prisma product record to the application's Product type.
export function parseProductJSON(rawProduct: PrismaProduct | null | undefined): Product {
  if (!rawProduct) {
    return {} as Product;
  }

  return {
    ...rawProduct,
    id: Number(rawProduct.id),
    price: Number(rawProduct.price || 0),
    oldPrice: rawProduct.oldPrice ? Number(rawProduct.oldPrice) : undefined,
    rating: Number(rawProduct.rating || 5.0),
    reviewsCount: Number(rawProduct.reviewsCount || 0),
    soldLast24h: rawProduct.soldLast24h ? Number(rawProduct.soldLast24h) : undefined,
    monogramX: rawProduct.monogramX ?? undefined,
    badgeText: rawProduct.badgeText || undefined,
    monogramY: rawProduct.monogramY ?? undefined,
    monogramWidth: rawProduct.monogramWidth ?? undefined,
    monogramRotation: rawProduct.monogramRotation ?? undefined,
    sizeChartTemplateId: rawProduct.sizeChartTemplateId || undefined,

    variants: ensureJSON<Variant[]>(rawProduct.variants, []),
    sizes: ensureJSON<string[] | undefined>(rawProduct.sizes, undefined),
    attributes: ensureJSON<ProductAttribute[] | undefined>(rawProduct.attributes, undefined),
    skus: ensureJSON<ProductSKU[] | undefined>(rawProduct.skus, undefined),
    richDetails: ensureJSON<RichDetailBlock[] | undefined>(rawProduct.richDetails, undefined),
    tabs: ensureJSON<{ title: string; content: string }[] | undefined>(rawProduct.tabs, undefined),
    bundleConfig: ensureJSON<BundleDiscountConfig | undefined>(rawProduct.bundleConfig, undefined),
    translations: ensureJSON<LocalizedTranslations | undefined>(rawProduct.translations, undefined),
    mixAndMatchConfig: ensureJSON<MixAndMatchConfig | undefined>(rawProduct.mixAndMatchConfig, undefined),
    bnplConfig: ensureJSON<BnplConfig | undefined>(rawProduct.bnplConfig, undefined),
    passportConfig: ensureJSON<PassportConfig | undefined>(rawProduct.passportConfig, undefined),
    sourcingConfig: ensureJSON<SourcingStage[] | undefined>(rawProduct.sourcingConfig, undefined),
    outletStock: ensureJSON<OutletStockItem[] | undefined>(rawProduct.outletStock, undefined),
    fbtConfig: ensureJSON<FbtConfig | undefined>(rawProduct.fbtConfig, undefined),
    customTrustBadges: ensureJSON<TrustBadgeItem[] | undefined>(rawProduct.customTrustBadges, undefined),
    threeSixtyFrames: ensureJSON<string[] | undefined>(rawProduct.threeSixtyFrames, undefined),
  };
}

// Converts an array of Prisma product records to the application's Product type.
export function parseProductsArray(rawProducts: PrismaProduct[]): Product[] {
  if (!Array.isArray(rawProducts)) return [];
  return rawProducts.map((p) => parseProductJSON(p));
}

// Converts a product data object to a Prisma create/update payload with proper JSON fields.
export function stringifyProductJSON(
  productData: Record<string, unknown>
): Prisma.ProductUncheckedCreateInput {
  const payload: Prisma.ProductUncheckedCreateInput = {
    title: String(productData.title || "Untitled Product"),
    category: String(productData.category || "General"),
    price: Number(productData.price || 0),
    image: String(productData.image || ""),
  };

  if (productData.sku !== undefined) payload.sku = productData.sku ? String(productData.sku) : null;
  if (productData.oldPrice !== undefined) payload.oldPrice = productData.oldPrice ? Number(productData.oldPrice) : null;
  if (productData.soldLast24h !== undefined) payload.soldLast24h = productData.soldLast24h ? Number(productData.soldLast24h) : null;
  if (productData.details !== undefined) payload.details = productData.details ? String(productData.details) : null;
  if (productData.care !== undefined) payload.care = productData.care ? String(productData.care) : null;
  if (productData.isFlashSale !== undefined) payload.isFlashSale = Boolean(productData.isFlashSale);
  if (productData.isTrending !== undefined) payload.isTrending = Boolean(productData.isTrending);
  if (productData.isDealOfTheDay !== undefined) payload.isDealOfTheDay = Boolean(productData.isDealOfTheDay);
  if (productData.badgeText !== undefined) payload.badgeText = productData.badgeText ? String(productData.badgeText) : null;
  if (productData.privateServicesEnabled !== undefined) payload.privateServicesEnabled = Boolean(productData.privateServicesEnabled);
  if (productData.arEnabled !== undefined) payload.arEnabled = Boolean(productData.arEnabled);
  if (productData.threeSixtyEnabled !== undefined) payload.threeSixtyEnabled = Boolean(productData.threeSixtyEnabled);
  if (productData.giftWrapAllowed !== undefined) payload.giftWrapAllowed = Boolean(productData.giftWrapAllowed);
  if (productData.monogramAllowed !== undefined) payload.monogramAllowed = Boolean(productData.monogramAllowed);
  if (productData.monogramX !== undefined) payload.monogramX = typeof productData.monogramX === "number" ? productData.monogramX : null;
  if (productData.monogramY !== undefined) payload.monogramY = typeof productData.monogramY === "number" ? productData.monogramY : null;
  if (productData.monogramWidth !== undefined) payload.monogramWidth = typeof productData.monogramWidth === "number" ? productData.monogramWidth : null;
  if (productData.monogramRotation !== undefined) payload.monogramRotation = typeof productData.monogramRotation === "number" ? productData.monogramRotation : null;
  if (productData.mtmAllowed !== undefined) payload.mtmAllowed = Boolean(productData.mtmAllowed);
  if (productData.arGltfUrl !== undefined) payload.arGltfUrl = productData.arGltfUrl ? String(productData.arGltfUrl) : null;
  if (productData.arUsdzUrl !== undefined) payload.arUsdzUrl = productData.arUsdzUrl ? String(productData.arUsdzUrl) : null;
  if (productData.sizeChartTemplateId !== undefined) payload.sizeChartTemplateId = productData.sizeChartTemplateId ? String(productData.sizeChartTemplateId) : null;

  // JSON fields: variants, sizes, attributes, skus, richDetails, tabs, and various configs.
  if (productData.variants !== undefined) {
    const parsedVariants = toJsonValue(productData.variants);
    payload.variants = (
      parsedVariants && parsedVariants !== Prisma.JsonNull
        ? parsedVariants
        : []
    ) as Prisma.InputJsonValue;
  }
  if (productData.sizes !== undefined) payload.sizes = toJsonValue(productData.sizes);
  if (productData.attributes !== undefined) payload.attributes = toJsonValue(productData.attributes);
  if (productData.skus !== undefined) payload.skus = toJsonValue(productData.skus);
  if (productData.richDetails !== undefined) payload.richDetails = toJsonValue(productData.richDetails);
  if (productData.tabs !== undefined) payload.tabs = toJsonValue(productData.tabs);
  if (productData.bundleConfig !== undefined) payload.bundleConfig = toJsonValue(productData.bundleConfig);
  if (productData.translations !== undefined) payload.translations = toJsonValue(productData.translations);
  if (productData.mixAndMatchConfig !== undefined) payload.mixAndMatchConfig = toJsonValue(productData.mixAndMatchConfig);
  if (productData.bnplConfig !== undefined) payload.bnplConfig = toJsonValue(productData.bnplConfig);
  if (productData.passportConfig !== undefined) payload.passportConfig = toJsonValue(productData.passportConfig);
  if (productData.sourcingConfig !== undefined) payload.sourcingConfig = toJsonValue(productData.sourcingConfig);
  if (productData.outletStock !== undefined) payload.outletStock = toJsonValue(productData.outletStock);
  if (productData.fbtConfig !== undefined) payload.fbtConfig = toJsonValue(productData.fbtConfig);
  if (productData.customTrustBadges !== undefined) payload.customTrustBadges = toJsonValue(productData.customTrustBadges);
  if (productData.threeSixtyFrames !== undefined) payload.threeSixtyFrames = toJsonValue(productData.threeSixtyFrames);

  return payload;
}
