// app/shop/page.tsx
// Server component controlling the boutique catalog collection page.
// Handles server-side faceted search, dynamic price aggregations, and category grouping.
// Equipped with zero-downtime fallback handling to prevent 500 errors when database is unreachable.

export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { Suspense } from "react";
import ShopClient from "./ShopClient";
import type { SearchQueryParams, SearchResult } from "@/lib/searchEngine";
import { executeScalableSearch } from "@/lib/searchEngine";
import { prisma } from "@/lib/prisma";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { PRODUCTS_DATA } from "@/lib/data";

interface ShopPageProps {
  searchParams: Promise<{
    search?: string;
    q?: string;
    category?: string;
    minPrice?: string;
    maxPrice?: string;
    rating?: string;
    sort?: string;
    page?: string;
    limit?: string;
  }>;
}

// The only sort orders the search engine accepts; the cast below stays safe
// because unknown values fall back to "featured".
const SORT_ORDERS: SearchQueryParams["sortBy"][] = ["featured", "price-asc", "price-desc", "rating", "alphabetical", "newest"];

// Mirrors the /api/search zod contract for the RSC path: a malformed value
// must read as "unset" (never NaN), so one bad shared link cannot poison the
// Prisma where-clause and silently drop the page into fallback mode.
function parseNumberParam(raw: string | undefined, opts: { min?: number; max?: number } = {}): number | undefined {
  if (raw === undefined || raw === "") return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) return undefined;
  if (opts.min !== undefined && n < opts.min) return undefined;
  if (opts.max !== undefined && n > opts.max) return undefined;
  return n;
}

// Database-unreachable fallback: applies the same filter semantics as the
// live search engine to the static demo catalog, so the page never shows
// "filtered" UI over unfiltered results.
function buildFallbackResult(
  query: string | undefined,
  categories: string[] | undefined,
  minPrice: number | undefined,
  maxPrice: number | undefined,
  minRating: number | undefined,
  sortBy: SearchQueryParams["sortBy"],
  page: number,
  limit: number
): SearchResult {
  let pool = [...PRODUCTS_DATA];

  if (query) {
    const q = query.toLowerCase();
    pool = pool.filter((p) =>
      [p.title, p.category, p.sku, p.details].some((field) => (field || "").toString().toLowerCase().includes(q))
    );
  }
  if (categories && categories.length > 0) {
    const lower = categories.map((c) => c.trim().toLowerCase());
    pool = pool.filter((p) => lower.includes((p.category || "").trim().toLowerCase()));
  }
  if (minPrice !== undefined) pool = pool.filter((p) => p.price >= minPrice);
  if (maxPrice !== undefined) pool = pool.filter((p) => p.price <= maxPrice);
  if (minRating !== undefined) {
    pool = pool.filter((p) => p.rating >= minRating && (p.reviewsCount || 0) > 0);
  }

  switch (sortBy) {
    case "price-asc": pool.sort((a, b) => a.price - b.price); break;
    case "price-desc": pool.sort((a, b) => b.price - a.price); break;
    case "rating": pool.sort((a, b) => b.rating - a.rating); break;
    case "alphabetical": pool.sort((a, b) => a.title.localeCompare(b.title)); break;
    case "newest": pool.sort((a, b) => b.id - a.id); break;
    default: pool.sort((a, b) => b.id - a.id);
  }

  const totalPages = Math.max(1, Math.ceil(pool.length / limit));
  const currentPage = Math.min(page, totalPages);

  return {
    products: pool.slice((currentPage - 1) * limit, currentPage * limit),
    pagination: {
      totalItems: pool.length,
      totalPages,
      currentPage,
      limit,
      hasMore: currentPage * limit < pool.length,
    },
  };
}

// Dynamic metadata generator with safe database fallback handling
export async function generateMetadata(props: ShopPageProps): Promise<Metadata> {
  let brandName = "Atelier";

  try {
    const settings = await getCachedStoreSettings();
    if (settings?.storeName) {
      brandName = settings.storeName;
    }
  } catch (_error) {
    // Fail gracefully to default branding if the database is unreachable
  }

  // Filtered/sorted/paginated variants are thin duplicates of /shop for
  // crawlers: keep them crawlable but out of the index, canonically /shop.
  const sp = await props.searchParams;
  const isFiltered = Boolean(
    sp.search || sp.q || sp.category || sp.minPrice || sp.maxPrice || sp.rating || sp.sort ||
    (sp.page && sp.page !== "1") || (sp.limit && sp.limit !== "12")
  );

  return {
    title: `The ${brandName} Shop | Curated Luxury Collection`,
    description: `Browse the ${brandName} curated luxury collection — filter by category, price, and rating.`,
    alternates: { canonical: "/shop" },
    ...(isFiltered ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ShopPage(props: ShopPageProps) {
  const searchParams = await props.searchParams;
  // Normalize search parameters with sensible defaults (validated, so a
  // malformed shared link degrades to "unset" instead of poisoning Prisma).
  const query = (searchParams.search || searchParams.q || "").trim() || undefined;
  const categories = searchParams.category
    ? searchParams.category
        .split(",")
        .map((c) => c.trim())
        .filter((c) => c.length > 0)
    : undefined;
  const minPrice = parseNumberParam(searchParams.minPrice, { min: 0 });
  const maxPrice = parseNumberParam(searchParams.maxPrice, { min: 0 });
  const minRating = parseNumberParam(searchParams.rating, { min: 1, max: 5 });
  const sortBy: SearchQueryParams["sortBy"] =
    searchParams.sort && (SORT_ORDERS as string[]).includes(searchParams.sort)
      ? (searchParams.sort as SearchQueryParams["sortBy"])
      : "featured";
  const page = parseNumberParam(searchParams.page, { min: 1 }) ?? 1;
  const limit = parseNumberParam(searchParams.limit, { min: 1, max: 60 }) ?? 12;

  const fallbackResult = buildFallbackResult(query, categories, minPrice, maxPrice, minRating, sortBy, page, limit);
  const fallbackPrices = PRODUCTS_DATA.map((p) => p.price);
  let absoluteMin = fallbackPrices.length > 0 ? Math.min(...fallbackPrices) : 0;
  let absoluteMax = fallbackPrices.length > 0 ? Math.max(...fallbackPrices) : 1000;

  const fallbackCategoryCounts: Record<string, number> = {};
  const fallbackAllCategories: string[] = [];

  PRODUCTS_DATA.forEach((p) => {
    if (p.category) {
      const cat = p.category.trim();
      fallbackCategoryCounts[cat] = (fallbackCategoryCounts[cat] || 0) + 1;
      if (!fallbackAllCategories.includes(cat)) {
        fallbackAllCategories.push(cat);
      }
    }
  });

  let searchResult: SearchResult = fallbackResult;

  let categoryCounts: Record<string, number> = fallbackCategoryCounts;
  let allCategories: string[] = fallbackAllCategories;

  try {
    // Attempt parallel database queries for live search, price aggregation, and category breakdown
    const [liveResult, priceAggregate, categoryCountsData] = await Promise.all([
      executeScalableSearch({
        query,
        categories,
        minPrice,
        maxPrice,
        minRating,
        sortBy,
        page,
        limit,
      }),
      prisma.product.aggregate({
        _min: { price: true },
        _max: { price: true },
      }),
      prisma.product.groupBy({
        by: ["category"],
        _count: { id: true },
      }),
    ]);

    if (liveResult && liveResult.products) {
      searchResult = liveResult;
    }

    if (priceAggregate._min.price !== null && priceAggregate._max.price !== null) {
      absoluteMin = Math.floor(priceAggregate._min.price);
      absoluteMax = Math.ceil(priceAggregate._max.price);
    }

    if (categoryCountsData && categoryCountsData.length > 0) {
      const liveCounts: Record<string, number> = {};
      const liveCategories: string[] = [];

      categoryCountsData.forEach((c) => {
        if (c.category) {
          const cat = c.category.trim();
          liveCounts[cat] = c._count.id;
          liveCategories.push(cat);
        }
      });

      categoryCounts = liveCounts;
      allCategories = liveCategories;
    }
  } catch (_error) {
    console.warn(
      "⚠️ [Maison Shop] Database unreachable or unconfigured. Serving demo catalog and precomputed filters."
    );
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg)]" />}>
      <ShopClient
        initialData={searchResult}
        initialCategories={allCategories}
        initialCategoryCounts={categoryCounts}
        absoluteMin={absoluteMin}
        absoluteMax={absoluteMax}
      />
    </Suspense>
  );
}
