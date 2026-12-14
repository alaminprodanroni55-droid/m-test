// lib/i18n-content.ts
// Resolves per-language overrides for database-driven storefront content
// (hero slides, products, blog posts). Each translatable model stores an
// optional `translations` JSON column shaped as:
//
//   { bn: { title: "...", subtitle: "..." }, ar: { title: "..." } }
//
// Only overridden fields are stored; everything else falls back to the
// base (English) column value, so existing rows keep working unchanged.

export const CONTENT_LANGUAGES = ["en", "bn", "ar"] as const;

export type ContentLanguage = (typeof CONTENT_LANGUAGES)[number];

export type LocalizedTranslationEntry = Record<string, string>;

// Long-form fields (full article bodies / serialized editorial blocks) need a
// much larger cap than short labels.
export const FIELD_LENGTH_LIMITS: Record<string, number> = {
  default: 5000,
  content: 100000,
  details: 20000,
  title: 300,
  badgeText: 120,
  richDetails: 100000,
  tabs: 100000,
  mamTitle: 200,
  mamQuote: 1000,
  customTrustBadges: 20000,
  passport: 5000,
  sourcing: 20000,
  category: 200,
  name: 300,
  city: 200,
  address: 500,
  footerNavConfig: 20000,
  headerNavConfig: 20000,
  trustBadgesConfig: 20000,
  aboutPillarsConfig: 20000,
  faqKicker: 200,
  faqTitle: 300,
  contactKicker: 200,
  contactTitle: 300,
  contactAtelierHeading: 200,
  contactHoursValue: 200,
  contactFormTitle: 200,
  privacyKicker: 200,
  privacyTitle: 200,
  privacySectionsConfig: 20000,
  termsKicker: 200,
  termsTitle: 200,
  termsSectionsConfig: 20000,
  refundKicker: 200,
  refundTitle: 200,
  refundSectionsConfig: 20000,
  onlinePaymentTitle: 200,
  onlinePaymentMethodsText: 300,
  bnplEmiBanks: 2000,
  flashTitle: 200,
  flashBadge: 120,
  dealBadge: 120,
  categoryCustomConfig: 20000,
  newsletterTitle: 300,
  newsletterSubtitle: 200,
  newsletterDesc: 2000,
  newsletterCtaText: 100,
  instructions: 4000,
};

export function fieldLengthLimit(field: string): number {
  return FIELD_LENGTH_LIMITS[field] ?? FIELD_LENGTH_LIMITS.default;
}

// Keyed by any enabled language code (bn/ar plus buyer-configured custom
// languages), so custom-language overrides type-check like built-in ones.
export type LocalizedTranslations = Record<string, LocalizedTranslationEntry>;

// Whitelists the text fields an administrator may translate per model. The
// singleton store settings row is split into one translation model per
// storefront section (footerConfig, headerNav, trustBadges, videoBanner,
// aboutPage) so each section gets its own Content Translations tab; they all
// write into the same `translations` JSON column. `storeSetting` is kept as
// a legacy alias covering every section field.
export const TRANSLATABLE_FIELDS: Record<
  "heroSlide" | "blogPost" | "product" | "storeSetting" | "lookbook" | "faq" | "footerConfig" | "headerNav" | "trustBadges" | "videoBanner" | "aboutPage" | "faqPage" | "contactPage" | "privacyPage" | "termsPage" | "refundPage" | "outlet" | "gatewayConfig" | "campaignConfig" | "categoryConfig" | "newsletter" | "paymentMethod" | "sizeChart",
  string[]
> = {
  heroSlide: ["title", "subtitle", "ctaText"],
  blogPost: ["title", "excerpt", "content"],
  product: ["title", "details", "care", "category", "badgeText", "richDetails", "tabs", "mamTitle", "mamQuote", "customTrustBadges", "passport", "sourcing"],
  lookbook: ["title", "description", "designerNote"],
  faq: ["question", "answer"],
  footerConfig: ["footerBrandDesc", "footerCopyrightText", "footerNavConfig"],
  headerNav: ["headerNavConfig"],
  trustBadges: ["trustBadgesConfig"],
  videoBanner: ["craftsmanshipTitle", "craftsmanshipSubtitle", "craftsmanshipCtaText"],
  aboutPage: ["aboutEstablished", "aboutStoryTitle", "aboutHeroImageAlt", "aboutRootsKicker", "aboutRootsTitle", "aboutRootsP1", "aboutRootsP2", "aboutPillarsConfig"],
  faqPage: ["faqKicker", "faqTitle"],
  contactPage: ["contactKicker", "contactTitle", "contactAtelierHeading", "contactHoursValue", "contactFormTitle"],
  privacyPage: ["privacyKicker", "privacyTitle", "privacySectionsConfig"],
  termsPage: ["termsKicker", "termsTitle", "termsSectionsConfig"],
  refundPage: ["refundKicker", "refundTitle", "refundSectionsConfig"],
  outlet: ["name", "city", "address"],
  gatewayConfig: ["onlinePaymentTitle", "onlinePaymentMethodsText", "bnplEmiBanks"],
  campaignConfig: ["flashTitle", "flashBadge", "dealBadge"],
  categoryConfig: ["categoryCustomConfig"],
  newsletter: ["newsletterTitle", "newsletterSubtitle", "newsletterDesc", "newsletterCtaText"],
  paymentMethod: ["name", "instructions"],
  sizeChart: ["instructions"],
  storeSetting: ["footerBrandDesc", "footerCopyrightText", "footerNavConfig", "headerNavConfig", "trustBadgesConfig", "craftsmanshipTitle", "craftsmanshipSubtitle", "craftsmanshipCtaText", "aboutEstablished", "aboutStoryTitle", "aboutHeroImageAlt", "aboutRootsKicker", "aboutRootsTitle", "aboutRootsP1", "aboutRootsP2", "aboutPillarsConfig", "faqKicker", "faqTitle", "contactKicker", "contactTitle", "contactAtelierHeading", "contactHoursValue", "contactFormTitle", "privacyKicker", "privacyTitle", "privacySectionsConfig", "termsKicker", "termsTitle", "termsSectionsConfig", "refundKicker", "refundTitle", "refundSectionsConfig", "onlinePaymentTitle", "onlinePaymentMethodsText", "bnplEmiBanks", "flashTitle", "flashBadge", "dealBadge", "categoryCustomConfig"],
};

export type TranslatableModel = keyof typeof TRANSLATABLE_FIELDS;

// Translation models that resolve to the singleton store settings row. They
// share one `translations` column, so writes must merge per-field instead of
// replacing the whole language entry (a section save must never erase
// another section's overrides).
export const STORE_SETTING_TRANSLATION_MODELS: ReadonlySet<TranslatableModel> = new Set([
  "storeSetting",
  "footerConfig",
  "headerNav",
  "trustBadges",
  "videoBanner",
  "aboutPage",
  "faqPage",
  "contactPage",
  "privacyPage",
  "termsPage",
  "refundPage",
  "gatewayConfig",
  "campaignConfig",
  "categoryConfig",
  "newsletter",
]);

// Whitelists submitted translation values for a model: unknown fields are
// dropped and strings are trimmed plus length-capped. Cleared (empty) strings
// are kept as "" so saving after deleting the editor text removes the stored
// override; every read-side resolver treats "" as no-override and falls back
// to the base text.
export function sanitizeTranslationValues(
  model: TranslatableModel,
  values: Record<string, unknown>
): LocalizedTranslationEntry {
  const allowed = TRANSLATABLE_FIELDS[model];
  const clean: LocalizedTranslationEntry = {};
  allowed.forEach((field) => {
    const raw = values[field];
    if (typeof raw === "string") {
      clean[field] = raw.slice(0, fieldLengthLimit(field)).trim();
    }
  });
  return clean;
}

// Returns true when the language code should engage the translations column.
export function usesTranslations(
  language: unknown
): language is Exclude<ContentLanguage, "en"> {
  return language === "bn" || language === "ar";
}

function parseTranslations(raw: unknown): LocalizedTranslations | null {
  if (raw === null || raw === undefined) return null;
  let value: unknown = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as LocalizedTranslations;
}

// Resolves a single display string for `field` on an entity that may carry
// per-language overrides. Safe against malformed JSON, wrong types, and
// empty strings. Returns the base `fallback` whenever no valid override
// exists for the requested language.
export function localizeText(
  entity: unknown,
  language: unknown,
  field: string,
  fallback: string
): string {
  if (!language || language === "en") return fallback;
  const translations = parseTranslations(
    (entity as { translations?: unknown } | null)?.translations
  );
  if (!translations) return fallback;
  const entries = translations[language as Exclude<ContentLanguage, "en">];
  if (!entries || typeof entries !== "object") return fallback;
  const override = entries[field];
  return typeof override === "string" && override.trim().length > 0
    ? override
    : fallback;
}

// Formats a date for the active content language instead of a hardcoded
// English format. Falls back to English whenever the locale is unknown or
// the runtime cannot format it. Works for custom languages too — their codes
// are validated BCP-47-style, so Intl resolves them directly.
export function formatLocalizedDate(
  date: Date | string | number,
  language: unknown
): string {
  const locale =
    typeof language === "string" && language && language !== "en"
      ? language === "bn"
        ? "bn-BD"
        : language
      : "en-US";
  try {
    return new Date(date).toLocaleDateString(locale, {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return new Date(date).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }
}

// Resolves a structured (JSON-serialized) override for `field`, such as the
// per-badge trust badge list or the digital passport details. Returns the
// parsed object only when a non-empty, well-formed JSON string override is
// stored for the requested language.
export function getStructuredOverride(
  entity: unknown,
  language: unknown,
  field: string
): Record<string, unknown> | null {
  if (!language || language === "en") return null;
  const translations = parseTranslations(
    (entity as { translations?: unknown } | null)?.translations
  );
  if (!translations) return null;
  const entries = translations[language as Exclude<ContentLanguage, "en">];
  if (!entries || typeof entries !== "object") return null;
  const raw = entries[field];
  if (typeof raw !== "string" || raw.trim().length === 0) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {}
  return null;
}

// Merges per-badge label/description overrides (stored as a serialized
// [{ label, description }] array) into the base badge list by index, so the
// storefront keeps the base icon, logo, and badge count untouched.
function mergeTranslatedBadges<
  T extends { label?: string; description?: string }
>(
  entity: unknown,
  language: unknown,
  field: string,
  badges: T[]
): T[] {
  if (!language || language === "en" || badges.length === 0) return badges;
  const translations = parseTranslations(
    (entity as { translations?: unknown } | null)?.translations
  );
  if (!translations) return badges;
  const entries = translations[language as Exclude<ContentLanguage, "en">];
  const raw = entries?.[field];
  if (typeof raw !== "string" || raw.trim().length === 0) return badges;
  let overrides: unknown;
  try {
    overrides = JSON.parse(raw);
  } catch {
    return badges;
  }
  if (!Array.isArray(overrides)) return badges;
  return badges.map((badge, i) => {
    const override = overrides[i] as { label?: unknown; description?: unknown } | undefined;
    if (!override || typeof override !== "object") return badge;
    const label =
      typeof override.label === "string" && override.label.trim() ? override.label : badge.label;
    const description =
      typeof override.description === "string" && override.description.trim()
        ? override.description
        : badge.description;
    return { ...badge, label, description };
  });
}

export function localizeTrustBadgeList<
  T extends { label?: string; description?: string }
>(
  entity: unknown,
  language: unknown,
  badges: T[]
): T[] {
  return mergeTranslatedBadges(entity, language, "customTrustBadges", badges);
}

// Merges translated heritage sourcing stages (stored as a serialized
// [{ phase, location, artisan, carbonOffset, details }] array) into the base
// stage list by index, so coordinates, GPS numbers, and ordering stay
// base-driven while every display string resolves per language.
export function localizeSourcingStages<
  T extends {
    phase?: string;
    location?: string;
    artisan?: string;
    carbonOffset?: string;
    details?: string;
  }
>(
  entity: unknown,
  language: unknown,
  stages: T[]
): T[] {
  if (!language || language === "en" || stages.length === 0) return stages;
  const translations = parseTranslations(
    (entity as { translations?: unknown } | null)?.translations
  );
  if (!translations) return stages;
  const entries = translations[language as Exclude<ContentLanguage, "en">];
  const raw = entries?.["sourcing"];
  if (typeof raw !== "string" || raw.trim().length === 0) return stages;
  let overrides: unknown;
  try {
    overrides = JSON.parse(raw);
  } catch {
    return stages;
  }
  if (!Array.isArray(overrides)) return stages;
  return stages.map((stage, i) => {
    const override = overrides[i] as Record<string, unknown> | undefined;
    if (!override || typeof override !== "object") return stage;
    const pick = (key: string, base: string | undefined) =>
      typeof override[key] === "string" && (override[key] as string).trim()
        ? (override[key] as string)
        : base;
    return {
      ...stage,
      phase: pick("phase", stage.phase),
      location: pick("location", stage.location),
      artisan: pick("artisan", stage.artisan),
      carbonOffset: pick("carbonOffset", stage.carbonOffset),
      details: pick("details", stage.details),
    };
  });
}

// Merges translated universal store trust badges (stored as a serialized
// [{ label, description }] array) into the base admin-defined badges by
// index, so ids, icons and custom logos stay base-driven.
export function localizeStoreTrustBadges<
  T extends { label?: string; description?: string }
>(
  entity: unknown,
  language: unknown,
  badges: T[]
): T[] {
  return mergeTranslatedBadges(entity, language, "trustBadgesConfig", badges);
}

// Merges translated footer navigation columns (stored as a serialized
// [{ title, links: [{ label }] }] array) into the base admin-defined columns
// by index, so href targets, ordering, and new-tab flags stay base-driven.
function mergeTranslatedNav<
  T extends {
    label?: string;
    title?: string;
    href?: string;
    openInNewTab?: boolean;
    links?: Array<{ label?: string; href?: string; openInNewTab?: boolean }>;
    children?: Array<{ label?: string; href?: string; openInNewTab?: boolean }>;
  }
>(
  entity: unknown,
  language: unknown,
  field: string,
  columns: T[]
): T[] {
  if (!language || language === "en" || columns.length === 0) return columns;
  const translations = parseTranslations(
    (entity as { translations?: unknown } | null)?.translations
  );
  if (!translations) return columns;
  const entries = translations[language as Exclude<ContentLanguage, "en">];
  const raw = entries?.[field];
  if (typeof raw !== "string" || raw.trim().length === 0) return columns;
  let overrides: unknown;
  try {
    overrides = JSON.parse(raw);
  } catch {
    return columns;
  }
  if (!Array.isArray(overrides)) return columns;
  return columns.map((column, c) => {
    const columnOverride = overrides[c] as
      | { label?: unknown; title?: unknown; links?: Array<{ label?: unknown }>; children?: Array<{ label?: unknown }> }
      | undefined;
    if (!columnOverride || typeof columnOverride !== "object") return column;

    const mergeLabels = (
      base: Array<{ label?: string; href?: string; openInNewTab?: boolean }> | undefined,
      override: Array<{ label?: unknown }> | undefined
    ) =>
      (base || []).map((link, l) => {
        const linkOverride = override?.[l];
        const label =
          linkOverride && typeof linkOverride.label === "string" && (linkOverride.label as string).trim()
            ? (linkOverride.label as string)
            : link.label;
        return { ...link, label };
      });

    const resolved = { ...column } as T & Record<string, unknown>;
    if (column.links) resolved.links = mergeLabels(column.links, columnOverride.links) as T["links"];
    if (column.children) resolved.children = mergeLabels(column.children, columnOverride.children) as T["children"];
    if ("title" in column) {
      resolved.title =
        typeof columnOverride.title === "string" && columnOverride.title.trim()
          ? columnOverride.title
          : column.title;
    }
    if ("label" in column) {
      resolved.label =
        typeof columnOverride.label === "string" && columnOverride.label.trim()
          ? columnOverride.label
          : column.label;
    }
    return resolved;
  });
}

export function localizeFooterNav<
  T extends {
    title?: string;
    links?: Array<{ label?: string; href?: string; openInNewTab?: boolean }>;
  }
>(
  entity: unknown,
  language: unknown,
  columns: T[]
): T[] {
  return mergeTranslatedNav(entity, language, "footerNavConfig", columns);
}

// Merges translated header/mobile navigation links (stored as a serialized
// [{ label, href, children: [{ label }] }] array) into the base admin-defined
// links by index, so href targets, ordering, and new-tab flags stay
// base-driven from the Header and Mobile Navigation admin section.
export function localizeHeaderNav<
  T extends {
    label?: string;
    href?: string;
    openInNewTab?: boolean;
    children?: Array<{ label?: string; href?: string; openInNewTab?: boolean }>;
  }
>(
  entity: unknown,
  language: unknown,
  links: T[]
): T[] {
  return mergeTranslatedNav(entity, language, "headerNavConfig", links);
}

// Merges per-field passport detail overrides (stored as a serialized object
// with the same keys as PassportConfig's display values) into the derived
// passport details.
export function localizePassportDetails<
  T extends Record<string, string | undefined>
>(
  entity: unknown,
  language: unknown,
  details: T
): T {
  const override = getStructuredOverride(entity, language, "passport");
  if (!override) return details;
  const merged = { ...details } as Record<string, string | undefined>;
  (Object.keys(details) as Array<keyof T>).forEach((key) => {
    const value = override[key as string];
    if (typeof value === "string" && value.trim()) {
      merged[key as string] = value;
    }
  });
  return merged as T;
}
