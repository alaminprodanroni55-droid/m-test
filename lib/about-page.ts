// lib/about-page.ts
//
// Parses and resolves the admin-editable About page content stored in the
// StoreSetting.aboutPageConfig JSON column. Every field is optional: when a
// value is unset the storefront falls back to the locale dictionary defaults,
// so the page renders the designed content until an admin overrides it.

import { localizeText } from "@/lib/i18n-content";

export interface AboutPillar {
  icon?: string;
  title?: string;
  body?: string;
}

export interface AboutPageConfig {
  established?: string;
  storyTitle?: string;
  heroImageUrl?: string;
  heroImageAlt?: string;
  rootsKicker?: string;
  rootsTitle?: string;
  rootsP1?: string;
  rootsP2?: string;
  pillars?: AboutPillar[];
}

// Defensively parses the stored config: accepts a serialized string or an
// already-parsed object, and drops malformed shapes so a corrupt row can
// never break the About page render.
export function parseAboutPageConfig(raw: unknown): Partial<AboutPageConfig> {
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

  let pillars: AboutPillar[] | undefined;
  if (Array.isArray(cfg.pillars)) {
    pillars = cfg.pillars
      .filter((p): p is Record<string, unknown> => typeof p === "object" && p !== null)
      .map((p) => ({
        icon: typeof p.icon === "string" && p.icon.trim() ? p.icon.trim() : undefined,
        title: typeof p.title === "string" && p.title.trim() ? p.title.trim() : undefined,
        body: typeof p.body === "string" && p.body.trim() ? p.body.trim() : undefined,
      }));
  }

  return {
    established: pickString("established"),
    storyTitle: pickString("storyTitle"),
    heroImageUrl: pickString("heroImageUrl"),
    heroImageAlt: pickString("heroImageAlt"),
    rootsKicker: pickString("rootsKicker"),
    rootsTitle: pickString("rootsTitle"),
    rootsP1: pickString("rootsP1"),
    rootsP2: pickString("rootsP2"),
    pillars: pillars && pillars.length > 0 ? pillars : undefined,
  };
}

// Resolves one About field: bn/ar overrides come from the central
// storeSetting translations column (editable via the Translations tab),
// then the admin-configured English value, then the locale dictionary
// default passed as `fallback`.
export function resolveAboutField(
  settings: unknown,
  language: unknown,
  field: string,
  configValue: string | undefined,
  fallback: string
): string {
  const localized = localizeText(settings, language, field, configValue || fallback);
  return localized || fallback;
}

// Merges translated pillar overrides (stored under the aboutPillarsConfig
// key as a serialized [{ title, body }] array) into the base pillars by
// index, mirroring how localizeFooterNav overlays navigation columns.
export function localizeAboutPillars(
  entity: unknown,
  language: unknown,
  pillars: AboutPillar[]
): AboutPillar[] {
  if (!language || language === "en") return pillars;
  const translations = (entity as { translations?: unknown } | null)?.translations;
  let parsed: unknown = translations;
  if (typeof translations === "string") {
    try {
      parsed = JSON.parse(translations);
    } catch {
      return pillars;
    }
  }
  const langEntries = (parsed as Record<string, Record<string, unknown>> | null)?.[
    language as string
  ];
  const rawOverrides = langEntries?.aboutPillarsConfig;
  let overrides: unknown = rawOverrides;
  if (typeof rawOverrides === "string") {
    try {
      overrides = JSON.parse(rawOverrides);
    } catch {
      return pillars;
    }
  }
  if (!Array.isArray(overrides)) return pillars;

  return pillars.map((pillar, i) => {
    const override = overrides[i] as { title?: unknown; body?: unknown } | undefined;
    if (!override || typeof override !== "object") return pillar;
    return {
      ...pillar,
      title:
        typeof override.title === "string" && override.title.trim()
          ? override.title
          : pillar.title,
      body:
        typeof override.body === "string" && override.body.trim()
          ? override.body
          : pillar.body,
    };
  });
}
