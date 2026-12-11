// lib/refund-page.ts
//
// Parses and resolves the admin-editable Refund & Return Policy page content
// stored in the StoreSetting.refundPageConfig JSON column. Every field is
// optional: when unset the storefront falls back to the locale dictionary
// defaults, so the page renders the designed legal copy until an admin
// overrides it.

import { localizeText } from "@/lib/i18n-content";

export interface RefundSection {
  title?: string;
  body?: string;
}

export interface RefundPageConfig {
  kicker?: string;
  title?: string;
  sections?: RefundSection[];
}

// Defensively parses the stored config: accepts a serialized string or an
// already-parsed object, and drops malformed shapes so a corrupt row can
// never break the Refund page render.
export function parseRefundPageConfig(raw: unknown): Partial<RefundPageConfig> {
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

  let sections: RefundSection[] | undefined;
  if (Array.isArray(cfg.sections)) {
    sections = cfg.sections
      .filter((s): s is Record<string, unknown> => typeof s === "object" && s !== null)
      .map((s) => ({
        title: typeof s.title === "string" && s.title.trim() ? s.title.trim() : undefined,
        body: typeof s.body === "string" && s.body.trim() ? s.body.trim() : undefined,
      }));
  }

  return {
    kicker: pickString("kicker"),
    title: pickString("title"),
    sections: sections && sections.length > 0 ? sections : undefined,
  };
}

// Resolves one Refund page field: bn/ar overrides come from the central
// storeSetting translations column (editable via the Translations tab), then
// the admin-configured English value, then the locale dictionary default
// passed as `fallback`.
export function resolveRefundField(
  settings: unknown,
  language: unknown,
  field: string,
  configValue: string | undefined,
  fallback: string
): string {
  const localized = localizeText(settings, language, field, configValue || fallback);
  return localized || fallback;
}

// Merges translated section overrides (stored under the refundSectionsConfig
// key as a serialized [{ title, body }] array) into the base sections by
// index, mirroring how localizeTermsSections overlays policy translations.
export function localizeRefundSections(
  entity: unknown,
  language: unknown,
  sections: RefundSection[]
): RefundSection[] {
  if (!language || language === "en") return sections;
  const translations = (entity as { translations?: unknown } | null)?.translations;
  let parsed: unknown = translations;
  if (typeof translations === "string") {
    try {
      parsed = JSON.parse(translations);
    } catch {
      return sections;
    }
  }
  const langEntries = (parsed as Record<string, Record<string, unknown>> | null)?.[
    language as string
  ];
  const rawOverrides = langEntries?.refundSectionsConfig;
  let overrides: unknown = rawOverrides;
  if (typeof rawOverrides === "string") {
    try {
      overrides = JSON.parse(rawOverrides);
    } catch {
      return sections;
    }
  }
  if (!Array.isArray(overrides)) return sections;

  return sections.map((section, i) => {
    const override = overrides[i] as { title?: unknown; body?: unknown } | undefined;
    if (!override || typeof override !== "object") return section;
    return {
      ...section,
      title:
        typeof override.title === "string" && override.title.trim()
          ? override.title
          : section.title,
      body:
        typeof override.body === "string" && override.body.trim()
          ? override.body
          : section.body,
    };
  });
}
