// lib/footer-nav.ts
// Shared normalization and safety helpers for the footer navigation config
// persisted in storeSettings.footerNavConfig. The same shape is written by
// the Footer manager (as a JSON string), normalized here, and read back by
// the storefront Footer and the admin dashboard.

export interface FooterNavLinkItem {
  label: string;
  href: string;
  openInNewTab?: boolean;
}

export interface FooterNavColumnItem {
  title: string;
  links: FooterNavLinkItem[];
}

const MAX_COLUMN_TITLE = 120;
const MAX_LINK_LABEL = 120;
const MAX_LINK_HREF = 500;

const asTrimmedString = (value: unknown, max: number): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

// Accepts relative paths ("/about"), in-page anchors ("#section"), absolute
// web URLs, and mail/tel schemes — everything else is rejected so a stray
// "javascript:" payload can never reach a rendered footer link.
export function isSafeFooterHref(href: string): boolean {
  const value = href.trim();
  if (!value) return false;
  if (value.startsWith("/") || value.startsWith("#")) return true;
  return /^(https?:\/\/|mailto:|tel:)/i.test(value);
}

// Coerces arbitrary parsed JSON into the canonical column shape: drops
// non-object entries, coerces every field to a trimmed string, guarantees a
// links array per column, and drops links with an unsafe or empty href.
export function normalizeFooterNavColumns(raw: unknown): FooterNavColumnItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((col): col is Record<string, unknown> => Boolean(col) && typeof col === "object" && !Array.isArray(col))
    .map((col) => {
      const linksRaw = Array.isArray(col.links) ? col.links : [];
      const links = linksRaw
        .filter((link): link is Record<string, unknown> => Boolean(link) && typeof link === "object")
        .map((link) => ({
          label: asTrimmedString(link.label, MAX_LINK_LABEL),
          href: asTrimmedString(link.href, MAX_LINK_HREF),
          ...(link.openInNewTab ? { openInNewTab: true } : {}),
        }))
        .filter((link) => link.label.length > 0 && link.href.length > 0 && isSafeFooterHref(link.href));
      return {
        title: asTrimmedString(col.title, MAX_COLUMN_TITLE),
        links,
      };
    })
    .filter((col) => col.title.length > 0 || col.links.length > 0);
}
