// app/category/[slug]/page.tsx
// This server component handles SEO-friendly category routes by redirecting
// /category/sneakers to /shop?category=Sneakers. It also generates metadata
// for the category page to improve search engine visibility and social sharing.

export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PRODUCTS_DATA } from "@/lib/data";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { getSiteBaseUrl } from "@/lib/siteUrl";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

// decodeURIComponent throws URIError on malformed escapes (e.g. /category/%zz),
// which bots and stray links probe regularly. Fall back to the raw slug so
// the visitor still lands on the shop instead of a 500 error page.
function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

// Category keys compare case-insensitively with hyphens and whitespace
// treated as equivalent, so a sitemap slug like "t-shirts" resolves to a
// catalog category stored as "T-Shirts".
function normalizeCategoryKey(value: string): string {
  return value.trim().toLowerCase().replace(/[-\s]+/g, " ");
}

// Resolves a decoded slug to the canonical catalog category name. The static
// demo catalog is only consulted when the database is unreachable — an
// intentionally emptied catalog must not resurrect demo categories.
async function resolveCanonicalCategory(decodedSlug: string): Promise<string> {
  const requestedKey = normalizeCategoryKey(decodedSlug);
  let catalogCategories: string[] = [];

  try {
    const grouped = await prisma.product.groupBy({ by: ["category"] });
    catalogCategories = grouped
      .map((g) => (g.category || "").trim())
      .filter((c): c is string => c.length > 0);
  } catch (e) {
    console.warn("[CategoryRoute] Failed to fetch categories from database:", e);
    catalogCategories = Array.from(
      new Set(PRODUCTS_DATA.map((p) => (p.category || "").trim()).filter(Boolean))
    );
  }

  const canonical = catalogCategories.find(
    (category) => normalizeCategoryKey(category) === requestedKey
  );
  return canonical ?? decodedSlug;
}

// Generates the page metadata based on the category slug, resolving the
// white-label store brand the same way the rest of the storefront does.
export async function generateMetadata(props: CategoryPageProps): Promise<Metadata> {
  const params = await props.params;
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";
  const baseUrl = await getSiteBaseUrl();
  const decodedCategory = decodeSlug(params.slug).replace(/-/g, " ");
  const capitalized = decodedCategory.charAt(0).toUpperCase() + decodedCategory.slice(1);

  return {
    title: `${capitalized} Collection | ${brandName}`,
    description: `Explore our curated selection of ${capitalized} masterpieces — ethically crafted with premium materials.`,
    alternates: {
      canonical: `${baseUrl}/shop?category=${encodeURIComponent(decodedCategory)}`,
    },
  };
}

// The page component redirects the category slug to the shop page with the
// canonical catalog category (original casing) as the filter, preserving
// the decoded category name.
export default async function CategoryPage(props: CategoryPageProps) {
  const params = await props.params;
  const decodedCategory = decodeSlug(params.slug).replace(/-/g, " ");
  const canonicalCategory = await resolveCanonicalCategory(decodedCategory);

  // Redirect the user to the shop page with the category filter applied.
  redirect(`/shop?category=${encodeURIComponent(canonicalCategory)}`);
}
