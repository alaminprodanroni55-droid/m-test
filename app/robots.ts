// app/robots.ts
// This file generates the robots.txt configuration for the site.
// It defines which user agents are allowed to crawl which paths,
// and points search engines to the sitemap location. The base URL is
// resolved from the actual request host so self-hosted and custom
// domains produce correct absolute URLs.

import type { MetadataRoute } from "next";
import { getSiteBaseUrl } from "@/lib/siteUrl";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const baseUrl = await getSiteBaseUrl();

  return {
    rules: {
      userAgent: "*", // Apply to all crawlers.
      allow: "/",     // Allow crawling of the entire site except the disallowed paths.
      disallow: [
        "/admin/",          // Administrative interfaces are not for public indexing.
        "/api/admin/",      // Admin API endpoints are restricted.
        "/checkout/",       // Checkout and payment pages should not be indexed.
        "/account/",        // User account pages contain private data.
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`, // Point crawlers to the sitemap for full index coverage.
  };
}
