// lib/cachedData.ts
// Provides resilient caching utilities for high-traffic database queries using Next.js unstable_cache.
// Implements granular tag invalidation, 1-hour revalidation windows, and built-in database error guards.

import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { parseProductsArray, parseProductJSON } from "@/lib/productSerializer";
import { PRODUCTS_DATA } from "@/lib/data";
import { DEMO_SIZE_CHARTS, DEMO_OUTLETS, DEMO_LOOKBOOK } from "@/lib/demoData";
import type { StoreOutlet, SizeChartTemplate } from "@/types/ecommerce";
import type { LookbookItem } from "@/components/Lookbook";

// Caches all active catalog products with safe demo fallback
export const getCachedProducts = unstable_cache(
  async () => {
    try {
      const raw = await prisma.product.findMany({
        orderBy: { id: "desc" },
      });
      return raw.length > 0 ? parseProductsArray(raw) : PRODUCTS_DATA;
    } catch (_error) {
      console.warn("⚠️ [cachedData] Failed to query products from database, serving static demo catalog.");
      return PRODUCTS_DATA;
    }
  },
  ["all-products-cache"],
  { tags: ["products"], revalidate: 3600 }
);

// Caches a single product by numerical identifier
export const getCachedSingleProduct = (id: number) =>
  unstable_cache(
    async () => {
      try {
        const dbProduct = await prisma.product.findUnique({
          where: { id },
        });
        if (dbProduct) return parseProductJSON(dbProduct);
        return PRODUCTS_DATA.find((p) => p.id === id) || null;
      } catch (_error) {
        return PRODUCTS_DATA.find((p) => p.id === id) || null;
      }
    },
    [`single-product-${id}`],
    { tags: [`product-${id}`, "products"], revalidate: 3600 }
  )();

// Caches store branding and operational settings
export const getCachedStoreSettings = unstable_cache(
  async () => {
    try {
      return await prisma.storeSetting.findUnique({
        where: { id: "store-config-default" },
      });
    } catch (_error) {
      // Return null so calling components safely default to standard branding
      return null;
    }
  },
  ["store-settings-cache"],
  { tags: ["settings"], revalidate: 3600 }
);

// Caches physical flagship boutique locations
export const getCachedStoreOutlets = unstable_cache(
  async () => {
    try {
      const outlets = await prisma.storeOutlet.findMany({
        where: { enabled: true },
        orderBy: { createdAt: "asc" },
      });
      return outlets.length > 0 ? (outlets as unknown as StoreOutlet[]) : (DEMO_OUTLETS as unknown as StoreOutlet[]);
    } catch (_error) {
      return DEMO_OUTLETS as unknown as StoreOutlet[];
    }
  },
  ["store-outlets-cache"],
  { tags: ["outlets", "settings"], revalidate: 3600 }
);

// Caches lookbook editorials so the homepage renders them server-side
// (matching the /api/lookbook normaliser for stringified productIds rows)
export const getCachedLookbooks = unstable_cache(
  async () => {
    try {
      const looks = await prisma.lookbook.findMany({
        orderBy: { date: "desc" },
      });
      if (looks.length === 0) return DEMO_LOOKBOOK as LookbookItem[];
      return looks.map((l) => ({
        id: l.id,
        title: l.title,
        description: l.description,
        image: l.image,
        category: l.category,
        designerNote: l.designerNote || undefined,
        productIds:
          typeof l.productIds === "string"
            ? JSON.parse(l.productIds)
            : (l.productIds as unknown as number[]),
      }));
    } catch (_error) {
      console.warn("⚠️ [cachedData] Failed to query lookbooks from database, serving static demo editorials.");
      return DEMO_LOOKBOOK as LookbookItem[];
    }
  },
  ["lookbook-cache"],
  { tags: ["lookbook"], revalidate: 3600 }
);

// Caches sizing directory templates
export const getCachedSizeCharts = unstable_cache(
  async () => {
    try {
      const charts = await prisma.sizeChartTemplate.findMany();
      if (charts.length > 0) {
        return charts.map((c) => ({
          id: c.id,
          name: c.name,
          headers: typeof c.headers === "string" ? JSON.parse(c.headers) : (c.headers as unknown as string[]),
          rows: typeof c.rows === "string" ? JSON.parse(c.rows) : (c.rows as unknown as Record<string, string>[]),
          guideImage: c.guideImage || undefined,
          instructions: c.instructions || undefined,
        }));
      }
      return DEMO_SIZE_CHARTS as unknown as SizeChartTemplate[];
    } catch (_error) {
      return DEMO_SIZE_CHARTS as unknown as SizeChartTemplate[];
    }
  },
  ["size-charts-cache"],
  { tags: ["size-charts"], revalidate: 3600 }
);
