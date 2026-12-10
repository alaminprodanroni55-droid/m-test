import { cookies } from "next/headers";
import en from "@/locales/en.json";
import bn from "@/locales/bn.json";
import ar from "@/locales/ar.json";

type TranslationValue = string | { [key: string]: TranslationValue };
type TranslationDictionary = Record<string, TranslationValue>;

const dictionaries: Record<string, TranslationDictionary> = { en, bn, ar };

export async function getServerTranslation() {
  const lang = (await cookies()).get("maison_language")?.value || "en";
  const dict = dictionaries[lang] || dictionaries.en;

  const t = (path: string, fallback = ""): string => {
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
