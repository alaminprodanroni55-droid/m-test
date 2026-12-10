// lib/data.ts
// Provides client-side data utilities and helper functions for product
// and blog data. Re-uses centralized demo datasets from demoData.ts
// and includes dynamic pricing logic, sizing directory, and guide labels.

import type { Product } from "@/types/ecommerce";
import { DEMO_PRODUCTS, DEMO_BLOGS } from "./demoData";

export interface BlogPost {
  id: string;
  image: string;
  date: string;
  category: string;
  title: string;
  excerpt: string;
  content?: string;
}

// Raw demonstration product contract with nullable field support
interface RawDemoProduct {
  id: number;
  sku?: string | null;
  image: string;
  category: string;
  title: string;
  price: number;
  oldPrice?: number | null;
  rating: number;
  reviewsCount: number;
  soldLast24h?: number | null;
  isFlashSale?: boolean;
  isTrending?: boolean;
  isDealOfTheDay?: boolean;
  details?: string | null;
  care?: string | null;
  variants?: unknown;
  sizes?: unknown;
  sizeChartTemplateId?: string | null;
  bundleConfig?: unknown;
  [key: string]: unknown;
}

// Transforms raw demo product data into fully typed Product objects,
// gracefully normalizing nullable and JSON-serialized fields.
export const PRODUCTS_DATA: Product[] = (DEMO_PRODUCTS as RawDemoProduct[]).map((p: RawDemoProduct) => ({
  ...p,
  oldPrice: p.oldPrice ?? undefined,
  sizeChartTemplateId: p.sizeChartTemplateId ?? undefined,
  variants: typeof p.variants === "string" ? JSON.parse(p.variants) : (Array.isArray(p.variants) ? p.variants : []),
  sizes: typeof p.sizes === "string" ? JSON.parse(p.sizes) : (Array.isArray(p.sizes) ? p.sizes : ["S", "M", "L", "XL"]),
  bundleConfig: typeof p.bundleConfig === "string" ? JSON.parse(p.bundleConfig) : p.bundleConfig,
})) as unknown as Product[];

// Formats demo blog posts with a default date if missing.
export const BLOG_POSTS: BlogPost[] = DEMO_BLOGS.map((b) => ({
  ...b,
  date: b.date || "June 24, 2026",
}));

// Calculates the dynamic price for a product variant and size combination.
// Adds a size premium for L and XL sizes.
export const getDynamicPrice = (product: Product, variantIndex: number, size: string): number => {
  const selectedVariant = product.variants?.[variantIndex];
  let basePrice = (selectedVariant && selectedVariant.price) ? Number(selectedVariant.price) : product.price;

  if (size === "L") basePrice += 10;
  else if (size === "XL") basePrice += 20;
  return basePrice;
};

// Directory of size charts for different product categories.
// Each category contains an array of size entries with corresponding measurements.
export const SIZING_DIRECTORY: Record<string, Record<string, string>[]> = {
  Fashion: [
    { size: "S", chest: "34 - 36 in", waist: "28 - 30 in", length: "26.5 in" },
    { size: "M", chest: "38 - 40 in", waist: "32 - 34 in", length: "27.5 in" },
    { size: "L", chest: "42 - 44 in", waist: "36 - 38 in", length: "28.5 in" },
    { size: "XL", chest: "46 - 48 in", waist: "40 - 42 in", length: "29.5 in" },
  ],
  Sneakers: [
    { size: "S", us: "7 - 8", uk: "6 - 7", eu: "40 - 41" },
    { size: "M", us: "8.5 - 9.5", uk: "7.5 - 8.5", eu: "42 - 43" },
    { size: "L", us: "10 - 11", uk: "9 - 10", eu: "44 - 45" },
    { size: "XL", us: "11.5 - 12.5", uk: "10.5 - 11.5", eu: "46 - 47" },
  ],
  Default: [
    { size: "S", wrist: "5.5 - 6.5 in", strap: "110 mm" },
    { size: "M", wrist: "6.5 - 7.5 in", strap: "120 mm" },
    { size: "L", wrist: "7.5 - 8.5 in", strap: "130 mm" },
    { size: "XL", wrist: "8.5 - 9.5 in", strap: "140 mm" },
  ],
};

// Human-readable labels for size chart headers across categories.
export const SIZING_HEADER_LABELS: Record<string, string> = {
  size: "Size",
  chest: "Chest",
  waist: "Waist",
  length: "Length",
  us: "US Sizing",
  uk: "UK Sizing",
  eu: "EU Sizing",
  wrist: "Wrist Fit",
  strap: "Strap Length",
};

// Default guide images for each product category.
export const SIZING_GUIDE_IMAGES: Record<string, string> = {
  Fashion: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&q=80",
  Sneakers: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500&q=80",
  Default: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80",
};
