// lib/video-banner.ts
// Shared sanitization for the admin-managed craftsmanship video banner
// fields. Both the settings API route and the admin tab validate through
// this helper so a stored banner can never carry script-style URLs or
// unbounded copy.

import { isValidNavHref } from "@/lib/header-nav";

const MAX_TEXT_LENGTH = 300;
const MAX_URL_LENGTH = 2048;
const MAX_HREF_LENGTH = 500;

// Video and poster sources must be full http(s) URLs — direct files
// (Supabase storage) or embeddable platform links. Script-style and
// scheme-relative values are rejected.
export function isValidVideoBannerUrl(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const url = value.trim();
  if (url.length === 0 || url.length > MAX_URL_LENGTH) return false;
  if (url.startsWith("//")) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

// The CTA accepts the same hrefs as the header nav: relative routes,
// in-page anchors, and absolute http(s) URLs only.
export function isValidVideoBannerCtaHref(value: unknown): boolean {
  return isValidNavHref(value);
}

function textOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text) return null;
  return text.slice(0, MAX_TEXT_LENGTH);
}

function urlOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (!url || url.length > MAX_URL_LENGTH) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return url;
  } catch {
    return null;
  }
}

function hrefOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const href = value.trim();
  if (!href || href.length > MAX_HREF_LENGTH) return null;
  return isValidNavHref(href) ? href : null;
}

// Whitelists and sanitizes the craftsmanship banner fields of a settings
// PATCH body. Invalid URLs become null (the storefront then treats the
// field as unset) instead of persisting a dangerous or broken value.
export function sanitizeVideoBannerInput(body: Record<string, unknown>): {
  craftsmanshipVideoSrc?: string | null;
  craftsmanshipPosterSrc?: string | null;
  craftsmanshipTitle?: string | null;
  craftsmanshipSubtitle?: string | null;
  craftsmanshipCtaText?: string | null;
  craftsmanshipCtaLink?: string | null;
} {
  const out: ReturnType<typeof sanitizeVideoBannerInput> = {};
  if (body.craftsmanshipVideoSrc !== undefined) {
    out.craftsmanshipVideoSrc = urlOrNull(body.craftsmanshipVideoSrc);
  }
  if (body.craftsmanshipPosterSrc !== undefined) {
    out.craftsmanshipPosterSrc = urlOrNull(body.craftsmanshipPosterSrc);
  }
  if (body.craftsmanshipTitle !== undefined) {
    out.craftsmanshipTitle = textOrNull(body.craftsmanshipTitle);
  }
  if (body.craftsmanshipSubtitle !== undefined) {
    out.craftsmanshipSubtitle = textOrNull(body.craftsmanshipSubtitle);
  }
  if (body.craftsmanshipCtaText !== undefined) {
    out.craftsmanshipCtaText = textOrNull(body.craftsmanshipCtaText);
  }
  if (body.craftsmanshipCtaLink !== undefined) {
    out.craftsmanshipCtaLink = hrefOrNull(body.craftsmanshipCtaLink);
  }
  return out;
}
