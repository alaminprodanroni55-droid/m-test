// app/robots.ts
// This file generates the robots.txt configuration for the site.
// It defines which user agents are allowed to crawl which paths,
// and points search engines to the sitemap location. The configuration
// is built dynamically using environment variables to ensure the base URL
// is correctly resolved in different deployment environments.

import type { MetadataRoute } from "next";

// Resolves the canonical base URL from environment variables,
// falling back to a development default if none are set.
function getBaseUrl(): string {
  if (process.env.NEXTAUTH_URL) return process.env.NEXTAUTH_URL.replace(/\/$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "https://your-domain.vercel.app";
}

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getBaseUrl();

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
