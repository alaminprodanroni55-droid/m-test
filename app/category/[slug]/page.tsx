// app/category/[slug]/page.tsx
// This server component handles SEO-friendly category routes by redirecting
// /category/sneakers to /shop?category=Sneakers. The route always redirects,
// so it emits no metadata of its own: canonical and social tags belong to the
// /shop destination that visitors and bots actually land on.

export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PRODUCTS_DATA } from "@/lib/data";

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

// Resolves a decoded slug to the canonical catalog category name, or null
// when nothing matches. The static demo catalog is only consulted when the
// database is unreachable — an intentionally emptied catalog must not
// resurrect demo categories.
async function resolveCanonicalCategory(decodedSlug: string): Promise<string | null> {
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

  return (
    catalogCategories.find(
      (category) => normalizeCategoryKey(category) === requestedKey
    ) ?? null
  );
}

// The page component redirects the category slug to the shop page with the
// canonical catalog category (original casing) as the filter. When the slug
// matches no live category — a typo or a retired collection — it redirects to
// the unfiltered shop instead of a dead-end "0 products" page.
export default async function CategoryPage(props: CategoryPageProps) {
  const params = await props.params;
  const decodedCategory = decodeSlug(params.slug).replace(/-/g, " ");
  const canonicalCategory = await resolveCanonicalCategory(decodedCategory);

  if (!canonicalCategory) {
    redirect("/shop");
  }

  redirect(`/shop?category=${encodeURIComponent(canonicalCategory)}`);
}
