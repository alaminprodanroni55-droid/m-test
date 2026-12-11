import { cookies } from "next/headers";
import en from "@/locales/en.json";
import bn from "@/locales/bn.json";
import ar from "@/locales/ar.json";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { parseUiStringOverrides, resolveUiString } from "@/lib/ui-strings";

type TranslationValue = string | { [key: string]: TranslationValue };
type TranslationDictionary = Record<string, TranslationValue>;

const dictionaries: Record<string, TranslationDictionary> = { en, bn, ar };

export async function getServerTranslation() {
  const lang = (await cookies()).get("maison_language")?.value || "en";
  const dict = dictionaries[lang] || dictionaries.en;

  // Admin-managed UI string overrides (UI Strings tab) win over the bundled
  // dictionary so the storefront copy can be tuned without code changes.
  const settings = await getCachedStoreSettings();
  const overrides = parseUiStringOverrides(settings?.uiStringOverrides);

  const t = (path: string, fallback = ""): string => {
    const override = resolveUiString(overrides, lang, path, "");
    if (override) return override;

    let current: TranslationValue = dict;
    for (const key of path.split(".")) {
      if (current && typeof current === "object" && key in current) {
        current = current[key];
      } else {
        return fallback;
      }
    }
    return typeof current === "string" ? current : fallback;
  };

  return t;
}
