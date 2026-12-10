// app/sitemap.ts
// This file generates the sitemap.xml for the site, used by search engines
// to discover and index all public pages. It includes static routes (home,
// shop, about, blog, faq, contact), dynamic product pages (fetched from
// the database or fallback to static data), and dynamic blog post pages.
// The sitemap is built on-demand and respects the lastModified and priority
// of each entry for optimal crawling.

import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { PRODUCTS_DATA, BLOG_POSTS } from "@/lib/data";
import { getSiteBaseUrl } from "@/lib/siteUrl";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = await getSiteBaseUrl();

  // Statically defined routes with their priorities and change frequencies.
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`, lastModified: new Date(), changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/shop`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/about`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/blog`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/faq`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/contact`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
  ];

  // Fetch product IDs from the database for dynamic product URLs.
  // If the database is unavailable, fall back to static product data.
  let products: { id: number }[] = [];
  try {
    products = await prisma.product.findMany({ select: { id: true } });
  } catch (e) {
    console.warn("[Sitemap] Failed to fetch dynamic products from database:", e);
  }

  const productUrls: MetadataRoute.Sitemap =
    products.length > 0
      ? products.map((p) => ({
          url: `${baseUrl}/product/${p.id}`,
          lastModified: new Date(),
          changeFrequency: "weekly",
          priority: 0.8,
        }))
      : PRODUCTS_DATA.map((p) => ({
          url: `${baseUrl}/product/${p.id}`,
          lastModified: new Date(),
          changeFrequency: "weekly",
          priority: 0.8,
        }));

  // Fetch blog post IDs and dates from the database for dynamic blog URLs.
  // If the database is unavailable, fall back to static blog data.
  let blogs: { id: string; date: Date | null }[] = [];
  try {
    blogs = await prisma.blogPost.findMany({ select: { id: true, date: true } });
  } catch (e) {
    console.warn("[Sitemap] Failed to fetch dynamic blog posts from database:", e);
  }

  const blogUrls: MetadataRoute.Sitemap =
    blogs.length > 0
      ? blogs.map((b) => ({
          url: `${baseUrl}/blog/${b.id}`,
          lastModified: new Date(b.date || Date.now()),
          changeFrequency: "monthly",
          priority: 0.7,
        }))
      : BLOG_POSTS.map((b) => ({
          url: `${baseUrl}/blog/${b.id}`,
          lastModified: new Date(),
          changeFrequency: "monthly",
          priority: 0.7,
        }));

  // Category collection pages (/category/<slug>) redirect to the filtered
  // shop; listing them gives search engines crawlable entry points per
  // category. Static fallback only when the database is unreachable — an
  // intentionally emptied catalog must not resurrect demo categories.
  let categoryNames: string[] = [];
  try {
    const grouped = await prisma.product.groupBy({ by: ["category"] });
    categoryNames = grouped
      .map((g) => (g.category || "").trim())
      .filter((c): c is string => c.length > 0);
  } catch (e) {
    console.warn("[Sitemap] Failed to fetch categories from database:", e);
    categoryNames = Array.from(
      new Set(PRODUCTS_DATA.map((p) => (p.category || "").trim()).filter(Boolean))
    );
  }

  const categoryUrls: MetadataRoute.Sitemap = categoryNames.map((category) => ({
    url: `${baseUrl}/category/${encodeURIComponent(category.toLowerCase().replace(/\s+/g, "-"))}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  // Combine all routes into a single array to serve as the complete sitemap.
  return [...staticRoutes, ...productUrls, ...blogUrls, ...categoryUrls];
}
