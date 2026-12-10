// lib/searchEngine.ts
// Provides a scalable product search engine with filtering, sorting,
// and pagination capabilities. Supports searching by title, category,
// SKU, and details, with price range, rating, and category filters.

import { prisma } from "@/lib/prisma";
import { parseProductsArray } from "@/lib/productSerializer";
import type { Product } from "@/types/ecommerce";
import type { Prisma } from "@prisma/client";

export interface SearchQueryParams {
  query?: string;
  categories?: string[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  sortBy?: "featured" | "price-asc" | "price-desc" | "rating" | "alphabetical" | "newest";
  page?: number;
  limit?: number;
}

export interface SearchResult {
  products: Product[];
  pagination: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    limit: number;
    hasMore: boolean;
  };
}

export async function executeScalableSearch(params: SearchQueryParams): Promise<SearchResult> {
  const requestedPage = Math.max(1, params.page || 1);
  const limit = Math.min(50, Math.max(1, params.limit || 12));

  const whereConditions: Prisma.ProductWhereInput[] = [];

  // Text search across multiple product fields.
  if (params.query && params.query.trim()) {
    const cleanQuery = params.query.trim();
    whereConditions.push({
      OR: [
        { title: { contains: cleanQuery, mode: "insensitive" } },
        { category: { contains: cleanQuery, mode: "insensitive" } },
        { sku: { contains: cleanQuery, mode: "insensitive" } },
        { details: { contains: cleanQuery, mode: "insensitive" } },
      ],
    });
  }

  // Category filter (supports multiple categories). Case-insensitive so
  // slug-derived links (/category/sneakers → ?category=sneakers) still match
  // a catalog category stored as "Sneakers".
  if (params.categories && params.categories.length > 0) {
    whereConditions.push({
      category: { in: params.categories, mode: "insensitive" },
    });
  }

  // Price range filter.
  if (params.minPrice !== undefined || params.maxPrice !== undefined) {
    whereConditions.push({
      price: {
        gte: params.minPrice ?? 0,
        lte: params.maxPrice ?? 999999,
      },
    });
  }

  // Minimum rating filter. Products with zero reviews are excluded even if
  // their stored rating is seeded high — the filter promises real customer
  // ratings, not defaults.
  if (params.minRating) {
    whereConditions.push({
      AND: [
        { rating: { gte: params.minRating } },
        { reviewsCount: { gt: 0 } },
      ],
    });
  }

  // "Top Rated Only" must not let review-less products with a seeded high
  // rating outrank genuinely reviewed ones — restrict to products that
  // actually have reviews.
  if (params.sortBy === "rating") {
    whereConditions.push({ reviewsCount: { gt: 0 } });
  }

  const where: Prisma.ProductWhereInput = whereConditions.length > 0 ? { AND: whereConditions } : {};

  // Determines the sort order based on the provided sort parameter.
  let orderBy: Prisma.ProductOrderByWithRelationInput = { id: "desc" };
  switch (params.sortBy) {
    case "price-asc":
      orderBy = { price: "asc" };
      break;
    case "price-desc":
      orderBy = { price: "desc" };
      break;
    case "rating":
      orderBy = { rating: "desc" };
      break;
    case "alphabetical":
      orderBy = { title: "asc" };
      break;
    case "newest":
      orderBy = { createdAt: "desc" };
      break;
    default:
      orderBy = { id: "desc" };
  }

  // Count first so an out-of-range page clamps to the last real page instead
  // of returning an empty product list.
  const totalItems = await prisma.product.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  const page = Math.min(requestedPage, totalPages);

  const rawProducts = await prisma.product.findMany({
    where,
    orderBy,
    skip: (page - 1) * limit,
    take: limit,
  });

  return {
    products: parseProductsArray(rawProducts),
    pagination: {
      totalItems,
      totalPages,
      currentPage: page,
      limit,
      hasMore: page < totalPages,
    },
  };
}
