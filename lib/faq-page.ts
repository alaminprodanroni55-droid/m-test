// lib/faq-page.ts
//
// Parses and resolves the admin-editable FAQ page content stored in the
// StoreSetting.faqPageConfig JSON column. Every field is optional: when a
// value is unset the storefront falls back to the locale dictionary defaults,
// so the page renders the designed copy until an admin overrides it.

import { localizeText } from "@/lib/i18n-content";

export interface FaqPageConfig {
  kicker?: string;
  title?: string;
}

// Defensively parses the stored config: accepts a serialized string or an
// already-parsed object, and drops malformed shapes so a corrupt row can
// never break the FAQ page render.
export function parseFaqPageConfig(raw: unknown): Partial<FaqPageConfig> {
  if (!raw) return {};
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return {};
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return {};
    }
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};

  const cfg = parsed as Record<string, unknown>;
  const pickString = (key: string): string | undefined =>
    typeof cfg[key] === "string" && (cfg[key] as string).trim() ? (cfg[key] as string).trim() : undefined;

  return {
    kicker: pickString("kicker"),
    title: pickString("title"),
  };
}

// Resolves one FAQ page field: bn/ar overrides come from the central
// storeSetting translations column (editable via the Translations tab), then
// the admin-configured English value, then the locale dictionary default
// passed as `fallback`.
export function resolveFaqField(
  settings: unknown,
  language: unknown,
  field: string,
  configValue: string | undefined,
  fallback: string
): string {
  const localized = localizeText(settings, language, field, configValue || fallback);
  return localized || fallback;
}
