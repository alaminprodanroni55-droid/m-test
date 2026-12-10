"use client";

// Per-section hook for the language switcher block. It owns the enabled
// languages state, buyer-defined custom languages, their hydration from the
// stored settings and the payload slice submitted to /api/admin/settings.
// lib/custom-languages.ts holds the shared validation rules used here and
// by the storefront language registry.

import { useCallback, useEffect, useMemo, useState } from "react";

import type { StoreSettings } from "@/types/ecommerce";
import {
  sanitizeCustomLanguages,
  validateCustomLanguage,
} from "@/lib/custom-languages";
import type { CustomLanguageConfig } from "@/lib/custom-languages";

export function useLanguageSettings(storeSettings: StoreSettings | null) {
  // Codes are kept as plain strings so buyer-defined custom languages flow
  // through the same state as the built-in en/bn/ar locales.
  const [enabledLanguages, setEnabledLanguages] = useState<string[]>(["en", "bn", "ar"]);
  const [defaultLanguage, setDefaultLanguage] = useState<string>("en");
  const [customLanguages, setCustomLanguages] = useState<CustomLanguageConfig[]>([]);

  useEffect(() => {
    if (!storeSettings?.languageConfig) return;
    const lc = storeSettings.languageConfig;

    const customs = sanitizeCustomLanguages(lc.customLanguages);
    setCustomLanguages(customs);

    const customCodes = customs.map((c) => c.code);
    const isValidCode = (l: string): boolean =>
      l === "en" || l === "bn" || l === "ar" || customCodes.includes(l);

    if (Array.isArray(lc.enabledLanguages) && lc.enabledLanguages.length > 0) {
      const filtered = lc.enabledLanguages.filter(isValidCode);
      if (filtered.length > 0) setEnabledLanguages(filtered);
    }
    if (lc.defaultLanguage && isValidCode(lc.defaultLanguage)) {
      setDefaultLanguage(lc.defaultLanguage);
    }
  }, [storeSettings]);

  const knownCodes = useMemo(
    () => ["en", "bn", "ar", ...customLanguages.map((c) => c.code)],
    [customLanguages]
  );

  // Validates and appends a custom language. It starts enabled so buyers can
  // switch to it immediately after saving.
  const addCustomLanguage = useCallback(
    (
      rawCode: string,
      rawLabel: string,
      rawFlag: string,
      rawDir: string
    ): { ok: boolean; error?: string } => {
      const result = validateCustomLanguage(rawCode, rawLabel, rawFlag, rawDir, knownCodes);
      if (!result.ok) return result;

      const fresh = result.value;
      setCustomLanguages((prev) => [...prev, fresh]);
      setEnabledLanguages((prev) => (prev.includes(fresh.code) ? prev : [...prev, fresh.code]));
      return { ok: true };
    },
    [knownCodes]
  );

  // Removes a custom language and cleans up every reference to it: dropped
  // from the enabled list, and if it was the default the default moves to
  // the first remaining enabled language (built-ins first when available).
  const removeCustomLanguage = useCallback(
    (code: string): { ok: boolean; error?: string } => {
      const target = customLanguages.find((c) => c.code === code);
      if (!target) return { ok: false, error: `Unknown custom language ${code}.` };

      const nextCustoms = customLanguages.filter((c) => c.code !== code);
      setCustomLanguages(nextCustoms);

      const nextEnabled = enabledLanguages.filter((l) => l !== code);
      setEnabledLanguages(nextEnabled.length ? nextEnabled : ["en"]);

      if (defaultLanguage === code) {
        const fallback =
          nextEnabled.find((l) => l === "en" || l === "bn" || l === "ar") || nextEnabled[0] || "en";
        setDefaultLanguage(fallback);
      }
      return { ok: true };
    },
    [customLanguages, enabledLanguages, defaultLanguage]
  );

  const languagePayload = {
    enabledLanguages,
    defaultLanguage,
    customLanguages,
  };

  return {
    enabledLanguages,
    setEnabledLanguages,
    defaultLanguage,
    setDefaultLanguage,
    customLanguages,
    addCustomLanguage,
    removeCustomLanguage,
    languagePayload,
  };
}
