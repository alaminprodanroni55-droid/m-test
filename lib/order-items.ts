// lib/order-items.ts
// Shared helpers for attributing order item strings ("Title (Variant) ×2")
// to catalog categories in sales analytics. Matching sorts product titles
// longest-first so a product whose title is a substring of another
// ("Rose" vs "Rose Gold Watch") cannot steal the attribution.

export interface CategoryAttributionProduct {
  title: string;
  category: string;
}

const GENERAL_RESERVE_CATEGORY = "General Reserve";

export function parseItemQuantity(itemStr: string): number {
  const qtyMatch = itemStr.match(/×\s*(\d+)/);
  const parsed = qtyMatch ? parseInt(qtyMatch[1], 10) : 1;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function resolveItemCategory(itemStr: string, products: CategoryAttributionProduct[]): string {
  const cleaned = itemStr
    .replace(/×\s*\d+|x\s*\d+|\*\s*\d+/gi, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  if (!cleaned) return GENERAL_RESERVE_CATEGORY;

  const candidates = products
    .map((p) => ({
      title: String(p.title || "").trim().toLowerCase(),
      category: String(p.category || "").trim(),
    }))
    .filter((p) => p.title.length > 0)
    .sort((a, b) => b.title.length - a.title.length);

  const exact = candidates.find((p) => p.title === cleaned);
  if (exact) return exact.category || GENERAL_RESERVE_CATEGORY;

  const contained = candidates.find((p) => cleaned.includes(p.title));
  return contained?.category || GENERAL_RESERVE_CATEGORY;
}
