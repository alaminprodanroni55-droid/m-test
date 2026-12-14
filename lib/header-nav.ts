// lib/header-nav.ts
// Shared sanitization for the admin-managed header & mobile navigation
// config. Both the settings API route and the storefront header validate
// through this helper so the persisted nav can never contain unknown link
// shapes, unsafe href schemes, oversized labels, or unbounded arrays.

export interface NavSubLinkItem {
  id?: string;
  label: string;
  href: string;
  openInNewTab?: boolean;
}

export interface NavLinkItem {
  id?: string;
  label: string;
  href: string;
  openInNewTab?: boolean;
  children?: NavSubLinkItem[];
}

const MAX_LABEL_LENGTH = 100;
const MAX_HREF_LENGTH = 500;
const MAX_LINKS = 20;
const MAX_CHILDREN = 12;

// Only relative routes, in-page anchors, and absolute http(s) URLs are
// accepted — scheme-relative and script-style hrefs are rejected.
export function isValidNavHref(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const href = value.trim();
  if (href.length === 0 || href.length > MAX_HREF_LENGTH) return false;
  if (href.startsWith("//")) return false;
  if (href.startsWith("/") || href.startsWith("#")) return true;
  try {
    const url = new URL(href);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function labelOrUndefined(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const label = value.trim();
  if (label.length === 0 || label.length > MAX_LABEL_LENGTH) return undefined;
  return label;
}

function sanitizeSubLink(candidate: unknown): NavSubLinkItem | null {
  if (typeof candidate !== "object" || candidate === null) return null;
  const item = candidate as Record<string, unknown>;
  const label = labelOrUndefined(item.label);
  if (!label || !isValidNavHref(item.href)) return null;
  return {
    ...(typeof item.id === "string" && item.id ? { id: item.id } : {}),
    label,
    href: (item.href as string).trim(),
    openInNewTab: item.openInNewTab === true,
  };
}

// Validates a nav config array link-by-link: entries without a valid label
// and a safe href are dropped entirely, sub-menus are capped and cleaned, and
// an explicit empty array is preserved (the admin can clear the menu).
// Non-array input yields an empty result so callers decide the fallback.
export function sanitizeHeaderNav(input: unknown): NavLinkItem[] {
  if (!Array.isArray(input)) return [];

  const result: NavLinkItem[] = [];
  for (const entry of input) {
    if (typeof entry !== "object" || entry === null) continue;
    const item = entry as Record<string, unknown>;
    const label = labelOrUndefined(item.label);
    if (!label || !isValidNavHref(item.href)) continue;

    const children = Array.isArray(item.children)
      ? item.children
          .slice(0, MAX_CHILDREN)
          .map(sanitizeSubLink)
          .filter((sub): sub is NavSubLinkItem => sub !== null)
      : undefined;

    result.push({
      ...(typeof item.id === "string" && item.id ? { id: item.id } : {}),
      label,
      href: (item.href as string).trim(),
      openInNewTab: item.openInNewTab === true,
      ...(children && children.length > 0 ? { children } : {}),
    });

    if (result.length >= MAX_LINKS) break;
  }

  return result;
}
