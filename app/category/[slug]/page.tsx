// app/category/[slug]/page.tsx
// This server component handles SEO-friendly category routes by redirecting
// /category/sneakers to /shop?category=Sneakers. It also generates metadata
// for the category page to improve search engine visibility and social sharing.

export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { redirect } from "next/navigation";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

// Generates the page metadata based on the category slug.
// The slug is decoded and formatted for the title and description.
export async function generateMetadata(props: CategoryPageProps): Promise<Metadata> {
  const params = await props.params;
  const decodedCategory = decodeURIComponent(params.slug).replace(/-/g, " ");
  const capitalized = decodedCategory.charAt(0).toUpperCase() + decodedCategory.slice(1);

  return {
    title: `${capitalized} Collection | Maison Luxury`,
    description: `Explore our curated selection of ${capitalized} masterpieces — ethically crafted with premium materials.`,
  };
}

// The page component redirects the category slug to the shop page with a
// category query parameter, preserving the decoded category name.
export default async function CategoryPage(props: CategoryPageProps) {
  const params = await props.params;
  const decodedCategory = decodeURIComponent(params.slug).replace(/-/g, " ");

  // Redirect the user to the shop page with the category filter applied.
  redirect(`/shop?category=${encodeURIComponent(decodedCategory)}`);
}
