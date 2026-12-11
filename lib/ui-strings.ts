// lib/ui-strings.ts
//
// Admin-editable UI string overrides. Every static label rendered through the
// translation dictionaries (locales/*.json) can be overridden per language
// from the dashboard "UI Strings" tab without touching code. Overrides are
// stored in StoreSetting.uiStringOverrides as a JSON blob keyed by language
// code and flat dotted keys:
//
//   { "bn": { "home.heroKicker": "…", "cart.title": "…" }, "ar": { … } }
//
// Resolution order everywhere: DB override → locale dictionary → fallback.

export const UI_STRING_MAX_LENGTH = 1000;

export type UiStringOverrides = Record<string, Record<string, string>>;

// Flattens a nested translation dictionary into dotted keys so every leaf
// string is addressable ("legal.terms.s1Title" → "…"). Non-string leaves are
// skipped.
export function flattenDictionary(
  dict: unknown,
  prefix = ""
): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof dict !== "object" || dict === null) return out;
  for (const [key, value] of Object.entries(dict as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      out[path] = value;
    } else if (typeof value === "object" && value !== null) {
      Object.assign(out, flattenDictionary(value, path));
    }
  }
  return out;
}

// Defensively parses the stored overrides blob: accepts a serialized string
// or an already-parsed object, keeps only string→string entries, and drops
// malformed shapes so a corrupt row can never break rendering.
export function parseUiStringOverrides(raw: unknown): UiStringOverrides {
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
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return {};
  }
  const out: UiStringOverrides = {};
  for (const [lang, entries] of Object.entries(
    parsed as Record<string, unknown>
  )) {
    if (!lang || typeof entries !== "object" || entries === null) continue;
    const langEntries: Record<string, string> = {};
    for (const [key, value] of Object.entries(
      entries as Record<string, unknown>
    )) {
      if (key && typeof value === "string" && value.trim()) {
        langEntries[key] = value;
      }
    }
    if (Object.keys(langEntries).length > 0) {
      out[lang] = langEntries;
    }
  }
  return out;
}

// Resolves one UI string: the admin override for the language wins, then the
// dictionary fallback passed by the caller.
export function resolveUiString(
  overrides: UiStringOverrides,
  language: unknown,
  key: string,
  fallback: string
): string {
  if (!language || typeof language !== "string") return fallback;
  const entries = overrides[language];
  if (!entries) return fallback;
  const override = entries[key];
  return typeof override === "string" && override.trim()
    ? override
    : fallback;
}

// Merges one language's entries into the overrides blob. A null (or blank)
// value deletes the override so the dictionary default shows again. Returns
// the updated blob; languages with no remaining entries are pruned.
export function mergeUiStringOverrides(
  current: unknown,
  language: string,
  entries: Record<string, string | null>
): UiStringOverrides {
  const blob = parseUiStringOverrides(current);
  const lang = language.trim();
  if (!lang || lang === "en") return blob;
  const merged: Record<string, string> = { ...(blob[lang] || {}) };
  for (const [key, value] of Object.entries(entries)) {
    if (!key) continue;
    if (value === null || !value.trim()) {
      delete merged[key];
    } else {
      merged[key] = value.trim().slice(0, UI_STRING_MAX_LENGTH);
    }
  }
  if (Object.keys(merged).length > 0) {
    blob[lang] = merged;
  } else {
    delete blob[lang];
  }
  return blob;
}
