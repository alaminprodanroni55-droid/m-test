// context/LanguageContext.tsx
// Manages multi-language support for the application. Provides a translation
// function (t) that resolves nested keys from locale JSON files, and handles
// direction (LTR/RTL) changes for Arabic support.

"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import en from "@/locales/en.json";

import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { sanitizeCustomLanguages } from "@/lib/custom-languages";
import { parseUiStringOverrides, resolveUiString } from "@/lib/ui-strings";

// Built-in codes keep autocomplete; buyer-defined custom languages arrive as
// arbitrary strings from the admin settings.
export type LanguageCode = "en" | "bn" | "ar" | (string & {});

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  flag: string;
  dir: "ltr" | "rtl";
}

export const LANGUAGES: LanguageOption[] = [
  { code: "en", label: "English", flag: "🇺🇸", dir: "ltr" },
  { code: "bn", label: "বাংলা", flag: "🇧🇩", dir: "ltr" },
  { code: "ar", label: "العربية", flag: "🇸🇦", dir: "rtl" },
];

type TranslationValue = string | { [key: string]: TranslationValue };
type TranslationDictionary = Record<string, TranslationValue>;

// English ships synchronously as the SSR-safe default dictionary. Bengali and
// Arabic are code-split and fetched only when actually selected, so no visitor
// downloads every locale (~55 kB gzip of JSON) just to browse in English.
// Loaded dictionaries are cached for the session and never fetched twice.
const staticDictionaries: Partial<Record<LanguageCode, TranslationDictionary>> = { en };

const dictionaryLoaders: Record<LanguageCode, () => Promise<TranslationDictionary>> = {
  en: () => Promise.resolve(staticDictionaries["en"]!),
  bn: () => import("@/locales/bn.json").then((m) => m.default as TranslationDictionary),
  ar: () => import("@/locales/ar.json").then((m) => m.default as TranslationDictionary),
};

const dictionaryPromiseCache = new Map<LanguageCode, Promise<TranslationDictionary>>();

// Deployment-configurable default locale. Falls back to English when the env
// var is unset or not one of the supported language codes.
export function resolveDefaultLanguage(): LanguageCode {
  const configured = process.env.NEXT_PUBLIC_DEFAULT_LOCALE as LanguageCode | undefined;
  if (configured && LANGUAGES.some((l) => l.code === configured)) {
    return configured;
  }
  return "en";
}

function loadDictionary(lang: LanguageCode): Promise<TranslationDictionary> {
  if (staticDictionaries[lang]) {
    return Promise.resolve(staticDictionaries[lang]!);
  }
  // Custom languages have no bundled dictionary: resolve nothing so the
  // lookup helper falls back to English below. Never throw.
  if (!dictionaryLoaders[lang]) {
    return Promise.resolve<TranslationDictionary>({});
  }
  let pending = dictionaryPromiseCache.get(lang);
  if (!pending) {
    pending = dictionaryLoaders[lang]();
    dictionaryPromiseCache.set(lang, pending);
  }
  return pending;
}

interface LanguageContextType {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (path: string, fallback?: string) => string;
  dir: "ltr" | "rtl";
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: ReactNode;
  initialLanguage?: LanguageCode;
}

export function LanguageProvider({ children, initialLanguage = resolveDefaultLanguage() }: LanguageProviderProps) {
  // Buyer-defined languages come from the admin-managed store settings.
  // Optional read: standalone mounts (tests) simply get no custom entries.
  const storeSettings = useOptionalStoreSettings();

  // Admin-managed UI string overrides (UI Strings tab) win over the bundled
  // dictionaries, so storefront copy is tunable without code changes.
  const uiOverrides = useMemo(
    () => parseUiStringOverrides(storeSettings?.uiStringOverrides),
    [storeSettings]
  );

  const customLanguages = useMemo<LanguageOption[]>(() => {
    const customs = sanitizeCustomLanguages(storeSettings?.languageConfig?.customLanguages);
    return customs.map((c) => ({
      code: c.code as LanguageCode,
      label: c.label,
      flag: c.flag,
      dir: c.dir,
    }));
  }, [storeSettings]);

  // One registry for validity checks and direction resolution: the three
  // bundled locales plus every custom language the store has registered.
  const allLanguages = useMemo(() => [...LANGUAGES, ...customLanguages], [customLanguages]);

  const [language, setLanguageState] = useState<LanguageCode>(initialLanguage);
  const [dir, setDir] = useState<"ltr" | "rtl">(
    allLanguages.find((l) => l.code === initialLanguage)?.dir || "ltr"
  );
  const [dictionaries, setDictionaries] = useState<Partial<Record<LanguageCode, TranslationDictionary>>>(
    staticDictionaries
  );

  const ensureDictionary = useCallback((lang: LanguageCode) => {
    // Custom languages resolve through the English fallback instead of an
    // empty dictionary, so never register them in the dictionary cache.
    if (staticDictionaries[lang] || !dictionaryLoaders[lang]) {
      return;
    }
    void loadDictionary(lang).then((dict) => {
      setDictionaries((prev) => (prev[lang] ? prev : { ...prev, [lang]: dict }));
    });
  }, []);

  // Always load the dictionary for the active language on mount. The
  // reconcile effect below only fires when localStorage disagrees with the
  // provider state, so a reload where both already agree (e.g. the server
  // served the cookie language) would otherwise leave that dictionary
  // unloaded and `t` would silently fall back to English. ensureDictionary
  // no-ops for English, custom languages, and already-cached dictionaries.
  useEffect(() => {
    ensureDictionary(language);
  }, [language, ensureDictionary]);

  // Reconcile the persisted language on mount. The dictionary is fetched in
  // parallel and applied only once ready, so `t` never resolves against a
  // missing dictionary: until then English remains the active source.
  // Custom languages skip the fetch entirely — they resolve via the English
  // fallback below.
  useEffect(() => {
    const saved = localStorage.getItem("maison_language") as LanguageCode | null;
    if (saved && allLanguages.some((l) => l.code === saved) && saved !== language) {
      if (saved === "en" || !dictionaryLoaders[saved]) {
        setLanguageState(saved);
        const matched = allLanguages.find((l) => l.code === saved);
        setDir(matched?.dir || "ltr");
        return;
      }
      let cancelled = false;
      void loadDictionary(saved).then((dict) => {
        if (cancelled) return;
        setDictionaries((prev) => (prev[saved] ? prev : { ...prev, [saved]: dict }));
        setLanguageState(saved);
        const matched = allLanguages.find((l) => l.code === saved);
        if (matched) setDir(matched.dir);
      });
      return () => {
        cancelled = true;
      };
    }
  }, [language, allLanguages]);

  // Persists language to both localStorage and cookie for server-side pre-rendering
  const setLanguage = useCallback((lang: LanguageCode) => {
    ensureDictionary(lang);
    setLanguageState(lang);

    if (typeof window !== "undefined") {
      localStorage.setItem("maison_language", lang);
      // Set persistent cookie for Next.js SSR evaluation on reload
      document.cookie = `maison_language=${lang}; path=/; max-age=31536000; SameSite=Lax`;
    }

    const matched = allLanguages.find((l) => l.code === lang);
    const newDir = matched ? matched.dir : "ltr";
    setDir(newDir);

    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("dir", newDir);
      document.documentElement.setAttribute("lang", lang);
    }
  }, [ensureDictionary, allLanguages]);

  const t = useCallback((path: string, fallback?: string): string => {
    const override = resolveUiString(uiOverrides, language, path, "");
    if (override) return override;

    const keys = path.split(".");
    let current: TranslationValue = dictionaries[language] || dictionaries["en"] || en;

    for (const key of keys) {
      if (typeof current === "object" && current !== null && key in current) {
        current = current[key];
      } else {
        return fallback || path;
      }
    }

    return typeof current === "string" ? current : fallback || path;
  }, [language, dictionaries, uiOverrides]);

  const languageValue = useMemo(
    () => ({ language, setLanguage, t, dir }),
    [language, setLanguage, t, dir]
  );

  return (
    <LanguageContext.Provider value={languageValue}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useTranslation must be used within a LanguageProvider");
  }
  return context;
}
