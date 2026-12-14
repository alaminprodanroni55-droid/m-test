// lib/press-logos.ts
// Shared sanitization for the admin-managed press partner logos. Both the
// press-logos API route and the admin tab validate through this helper so a
// stored partner can never carry script-style URLs, an unbounded name, or an
// unbounded logo count.

import { isValidNavHref } from "@/lib/header-nav";

export const MAX_PRESS_LOGOS = 20;

const MAX_NAME_LENGTH = 200;
const MAX_URL_LENGTH = 2048;

// Logo images must be full http(s) URLs — direct files (Supabase storage) or
// platform links. Script-style and scheme-relative values are rejected.
export function isValidPressLogoUrl(value: unknown): boolean {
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

// The article redirect accepts the same hrefs as the header nav: relative
// routes, in-page anchors, and absolute http(s) URLs only.
export function isValidPressLinkUrl(value: unknown): boolean {
  if (typeof value !== "string" || value.trim().length === 0) return true;
  return isValidNavHref(value);
}

export function pressNameOrEmpty(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, MAX_NAME_LENGTH);
}

export function pressUrlOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (!url || url.length > MAX_URL_LENGTH) return null;
  return url;
}
