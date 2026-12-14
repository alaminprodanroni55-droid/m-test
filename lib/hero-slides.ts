// lib/hero-slides.ts
// Shared sanitization for the admin-managed homepage hero banners. Both the
// hero-slides API route and the admin tab validate through this helper so a
// stored banner can never carry script-style URLs, oversized copy, or an
// unbounded slide count.

import { isValidNavHref } from "@/lib/header-nav";

export const HERO_SLIDE_TYPES = ["image", "video"] as const;
export const MAX_HERO_SLIDES = 20;

const MAX_TITLE_LENGTH = 300;
const MAX_SUBTITLE_LENGTH = 300;
const MAX_CTA_TEXT_LENGTH = 80;
const MAX_URL_LENGTH = 2048;
const MAX_HREF_LENGTH = 500;

// Media sources must be full http(s) URLs — direct files (Supabase storage)
// or platform links. Script-style and scheme-relative values are rejected.
export function isValidHeroMediaUrl(value: unknown): boolean {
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
export function isValidHeroCtaHref(value: unknown): boolean {
  return isValidNavHref(value);
}

export function normalizeHeroSlideType(value: unknown): "image" | "video" {
  return value === "video" ? "video" : "image";
}

export function heroTitleOrEmpty(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, MAX_TITLE_LENGTH);
}

export function heroSubtitleOrEmpty(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, MAX_SUBTITLE_LENGTH);
}

export function heroCtaTextOrDefault(value: unknown): string {
  if (typeof value !== "string") return "Explore Collection";
  const text = value.trim();
  return text ? text.slice(0, MAX_CTA_TEXT_LENGTH) : "Explore Collection";
}

export function heroCtaLinkOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const href = value.trim();
  if (!href || href.length > MAX_HREF_LENGTH) return null;
  return isValidNavHref(href) ? href : null;
}
