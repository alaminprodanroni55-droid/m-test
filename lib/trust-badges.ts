// lib/trust-badges.ts
// Shared normalization for the universal trust badge list persisted in
// `storeSettings.trustBadgesConfig`. One sanitizer for the admin save path,
// the settings API, and the load path so a malformed badge entry can never
// reach the storefront: items without a title are dropped, strings are
// trimmed and capped, icon names fall back to the shield glyph, and logo
// URLs must be full http(s) URLs to survive.

import { isValidHttpUrl } from "@/lib/settings-validation";

export interface TrustBadgeRecord {
  id: string;
  iconName: string;
  label: string;
  description: string;
  customLogoUrl: string;
}

export const TRUST_BADGE_LIMITS = {
  label: 80,
  description: 140,
  customLogoUrl: 2048,
} as const;

const ICON_NAME_LIMIT = 40;
const ID_LIMIT = 60;
const ICON_FALLBACK = "ShieldCheck";

// Normalizes a trust badge list from a JSON string or an already-parsed
// array. Never throws: malformed input degrades to an empty list.
export function normalizeTrustBadges(raw: unknown): TrustBadgeRecord[] {
  let value: unknown = raw;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    try {
      value = JSON.parse(trimmed);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];

  const badges: TrustBadgeRecord[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const record = item as Record<string, unknown>;

    const label = typeof record.label === "string" ? record.label.trim().slice(0, TRUST_BADGE_LIMITS.label) : "";
    if (!label) continue;

    const rawIcon = typeof record.iconName === "string" ? record.iconName.trim().slice(0, ICON_NAME_LIMIT) : "";
    const description =
      typeof record.description === "string" ? record.description.trim().slice(0, TRUST_BADGE_LIMITS.description) : "";
    let customLogoUrl =
      typeof record.customLogoUrl === "string" ? record.customLogoUrl.trim().slice(0, TRUST_BADGE_LIMITS.customLogoUrl) : "";
    if (customLogoUrl && !isValidHttpUrl(customLogoUrl)) customLogoUrl = "";

    const id =
      typeof record.id === "string" && record.id.trim()
        ? record.id.trim().slice(0, ID_LIMIT)
        : `tb-${badges.length + 1}-${Date.now()}`;

    badges.push({ id, iconName: rawIcon || ICON_FALLBACK, label, description, customLogoUrl });
  }
  return badges;
}
