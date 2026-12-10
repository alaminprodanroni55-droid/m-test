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

// Dynamic metadata generator with safe database fallback handling
export async function generateMetadata(): Promise<Metadata> {
  let brandName = "Atelier";

  try {
    const settings = await getCachedStoreSettings();
    if (settings?.storeName) {
      brandName = settings.storeName;
    }
  } catch (_error) {
    // Fail gracefully to default branding if the database is unreachable
  }

  return {
    title: `The ${brandName} Shop | Curated Luxury Collection`,
    description: `Browse the ${brandName} curated luxury collection — filter by category, price, and rating.`,
  };
}

export default async function ShopPage(props: ShopPageProps) {
  const searchParams = await props.searchParams;
  // Normalize search parameters with sensible defaults
  const query = searchParams.search || searchParams.q || undefined;
  const categories = searchParams.category
    ? searchParams.category
        .split(",")
        .map((c) => c.trim())
        .filter((c) => c.length > 0)
    : undefined;
  const minPrice = searchParams.minPrice ? Number(searchParams.minPrice) : undefined;
  const maxPrice = searchParams.maxPrice ? Number(searchParams.maxPrice) : undefined;
  const minRating = searchParams.rating ? Number(searchParams.rating) : undefined;
  const sortBy = (searchParams.sort as SearchQueryParams["sortBy"]) || "featured";
  const page = Number(searchParams.page || 1);
  const limit = Number(searchParams.limit || 12);

  // Compute fallback dataset from local static data to guarantee 100% uptime
  const fallbackLimit = Number.isFinite(limit) && limit >= 1 ? Math.min(50, Math.floor(limit)) : 12;
  const fallbackTotalPages = Math.max(1, Math.ceil(PRODUCTS_DATA.length / fallbackLimit));
  const fallbackPage = Number.isFinite(page) && page >= 1 ? Math.min(Math.floor(page), fallbackTotalPages) : 1;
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

  // Construct default search result for fallback mode
  let searchResult: SearchResult = {
    products: PRODUCTS_DATA.slice((fallbackPage - 1) * fallbackLimit, fallbackPage * fallbackLimit),
    pagination: {
      totalItems: PRODUCTS_DATA.length,
      totalPages: fallbackTotalPages,
      currentPage: fallbackPage,
      limit: fallbackLimit,
      hasMore: fallbackPage * fallbackLimit < PRODUCTS_DATA.length,
    },
  };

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
