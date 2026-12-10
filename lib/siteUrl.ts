// lib/siteUrl.ts
// Resolves the canonical site origin for SEO metadata (canonical URLs,
// Open Graph, JSON-LD). Prefers the actual request host so self-hosted
// and custom domains produce correct absolute URLs, then falls back to
// the deployment environment variables.

import { headers } from "next/headers";

export async function getSiteBaseUrl(): Promise<string> {
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") || h.get("host");
    if (host) {
      const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
      return `${proto}://${host}`;
    }
  } catch {}

  if (process.env.NEXTAUTH_URL) return process.env.NEXTAUTH_URL.replace(/\/$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "https://your-domain.vercel.app";
}
