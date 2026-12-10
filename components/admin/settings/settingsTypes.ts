// components/admin/settings/settingsTypes.ts
// Shared item contracts, JSON list parsing and default lists for
// the social links, payment badges and category override managers.

import { DEMO_PAYMENT_BADGES } from "@/lib/demoData";

export interface SocialLinkItem {
  id: string;
  name: string;
  url: string;
  iconUrl?: string;
}

export interface PaymentBadgeItem {
  id: string;
  name: string;
  badgeText: string;
  logoUrl?: string;
}

export interface CategoryOverrideItem {
  categoryName: string;
  customImage?: string;
  customTitle?: string;
}

export function safeParseJSONList<T>(activeStr: string | T[] | undefined, fallback: T[]): T[] {
  if (!activeStr) return fallback;
  try {
    const parsed = typeof activeStr === "string" ? JSON.parse(activeStr) : activeStr;
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export const DEFAULT_SOCIAL_LIST: SocialLinkItem[] = [
  { id: "s1", name: "Facebook", url: "https://facebook.com", iconUrl: "" },
  { id: "s2", name: "Instagram", url: "https://instagram.com", iconUrl: "" },
  { id: "s3", name: "Twitter / X", url: "https://twitter.com", iconUrl: "" },
];

export const DEFAULT_PAYMENT_LIST: PaymentBadgeItem[] = DEMO_PAYMENT_BADGES;
