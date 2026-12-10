// app/api/search/route.ts
// This API endpoint provides a scalable product search with advanced filtering,
// sorting, and pagination. It accepts query parameters for search text, category
// filtering, price range, minimum rating, sorting order, and pagination controls.
// The search is powered by a dedicated search engine module that optimizes
// performance for large product catalogs.

import { NextResponse } from "next/server";
import { z } from "zod";
import { executeScalableSearch } from "@/lib/searchEngine";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

// Tightens raw query params into typed, bounded values before the
// search engine sees them (NaN and oversized pages become 400s).
const SearchQuerySchema = z.object({
  q: z.string().max(200).optional(),
  categories: z
    .array(z.string().max(120))
    .max(30)
    .optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  sortBy: z.enum(["featured", "price-asc", "price-desc", "newest", "rating", "alphabetical"]).default("featured"),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(60).default(12),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const parsed = SearchQuerySchema.safeParse({
      q: searchParams.get("q") || undefined,
      categories: searchParams.get("categories")?.split(","),
      minPrice: searchParams.get("minPrice") || undefined,
      maxPrice: searchParams.get("maxPrice") || undefined,
      minRating: searchParams.get("minRating") || undefined,
      sortBy: searchParams.get("sortBy") || undefined,
      page: searchParams.get("page") || undefined,
      limit: searchParams.get("limit") || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid search parameters." },
        { status: 400 }
      );
    }

    const { q: query, categories, minPrice, maxPrice, minRating, sortBy, page, limit } = parsed.data;

    // Execute the search with all provided filters.
    const result = await executeScalableSearch({
      query,
      categories,
      minPrice,
      maxPrice,
      minRating,
      sortBy,
      page,
      limit,
    });

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error, "Execute Scalable Search");
  }
}
