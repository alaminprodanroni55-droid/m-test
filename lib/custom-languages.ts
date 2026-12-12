// lib/custom-languages.ts
//
// Pure logic for buyer-defined custom storefront languages. A custom language
// extends the three bundled locales (en/bn/ar) with any BCP-47-style code,
// display label, optional flag emoji and text direction. Until dedicated UI
// strings exist for the new code, every translation lookup falls back to the
// English dictionary, so adding a language is always safe.

export interface CustomLanguageConfig {
  code: string;
  label: string;
  flag: string;
  dir: "ltr" | "rtl";
}

export const BUILT_IN_LANGUAGE_CODES = ["en", "bn", "ar"] as const;

export const CUSTOM_LANGUAGE_CODE_PATTERN = /^[a-z]{2,8}$/;

export const MAX_CUSTOM_LANGUAGES = 20;

export type CustomLanguageResult =
  | { ok: true; value: CustomLanguageConfig }
  | { ok: false; error: string };

// Validates a new custom language against the codes that already exist
// (built-ins plus previously added customs).
export function validateCustomLanguage(
  rawCode: string,
  rawLabel: string,
  rawFlag: string,
  rawDir: string,
  existingCodes: string[]
): CustomLanguageResult {
  const code = (rawCode || "").trim().toLowerCase();
  const label = (rawLabel || "").trim();
  const flag = (rawFlag || "").trim() || "🌐";
  const dir = rawDir === "rtl" ? "rtl" : "ltr";

  if (!CUSTOM_LANGUAGE_CODE_PATTERN.test(code)) {
    return { ok: false, error: "Language code must be 2-8 lowercase letters, e.g. es or fr." };
  }

  if (BUILT_IN_LANGUAGE_CODES.includes(code as (typeof BUILT_IN_LANGUAGE_CODES)[number])) {
    return { ok: false, error: `${code} is a built-in language and cannot be added again.` };
  }

  if (existingCodes.includes(code)) {
    return { ok: false, error: `${code} has already been added.` };
  }

  if (!label) {
    return { ok: false, error: "Display name is required, e.g. Español." };
  }

  if (label.length > 40) {
    return { ok: false, error: "Display name must be 40 characters or fewer." };
  }

  if (existingCodes.length >= MAX_CUSTOM_LANGUAGES) {
    return { ok: false, error: `A maximum of ${MAX_CUSTOM_LANGUAGES} custom languages is allowed.` };
  }

  return { ok: true, value: { code, label, flag, dir } };
}

// Normalises arbitrary persisted JSON into a safe custom-language list.
// Invalid entries are dropped so a corrupted settings blob can never crash
// the storefront language registry.
export function sanitizeCustomLanguages(raw: unknown): CustomLanguageConfig[] {
  if (!Array.isArray(raw)) return [];

  const seen = new Set<string>(BUILT_IN_LANGUAGE_CODES);
  const result: CustomLanguageConfig[] = [];

  for (const entry of raw) {
    if (typeof entry !== "object" || entry === null) continue;
    const record = entry as Record<string, unknown>;
    const code = String(record.code ?? "").trim().toLowerCase();
    const label = String(record.label ?? "").trim();
    const flag = String(record.flag ?? "").trim() || "🌐";
    const dir = record.dir === "rtl" ? "rtl" : "ltr";

    if (!CUSTOM_LANGUAGE_CODE_PATTERN.test(code) || !label || label.length > 40) continue;
    if (seen.has(code)) continue;

    seen.add(code);
    result.push({ code, label, flag, dir });
    if (result.length >= MAX_CUSTOM_LANGUAGES) break;
  }

  return result;
}

// The two built-in storefront languages that accept admin translations,
// expressed in the same shape as custom languages so translation tabs can
// render built-ins and customs from one list.
export const ADMIN_TRANSLATION_BUILT_INS: CustomLanguageConfig[] = [
  { code: "bn", label: "Bengali (বাংলা)", flag: "🇧🇩", dir: "ltr" },
  { code: "ar", label: "Arabic (العربية)", flag: "🇸🇦", dir: "rtl" },
];

// Full language list for the admin translation tabs: built-in bn/ar plus the
// buyer's configured custom languages. Accepts either the whole
// StoreSetting.languageConfig object or the raw customLanguages array.
// Corrupted or hostile settings blobs are neutralized by
// sanitizeCustomLanguages, so the list is always safe.
export function adminTranslationLanguages(raw: unknown): CustomLanguageConfig[] {
  const customs =
    Array.isArray(raw)
      ? raw
      : raw && typeof raw === "object" && !Array.isArray(raw)
        ? (raw as { customLanguages?: unknown }).customLanguages
        : null;
  return [...ADMIN_TRANSLATION_BUILT_INS, ...sanitizeCustomLanguages(customs)];
}
