// __tests__/unit/locales.test.ts
// Guards translation dictionary integrity across all supported languages.
// The test fails when a locale file drifts out of parity with the English
// base dictionary (missing or extra keys) or when a translation contains an
// empty value or loses a template placeholder such as {brand}.

import en from "@/locales/en.json";
import ar from "@/locales/ar.json";
import bn from "@/locales/bn.json";

type Locale = Record<string, unknown>;

const locales: Array<[string, Locale]> = [
  ["en", en as Locale],
  ["ar", ar as Locale],
  ["bn", bn as Locale],
];

function leafPaths(obj: unknown, prefix = ""): string[] {
  return Object.entries(obj as Record<string, unknown>).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return value !== null && typeof value === "object"
      ? leafPaths(value, path)
      : [path];
  });
}

describe("Locale dictionaries", () => {
  const basePathSet = new Set(leafPaths(en));

  it("English base dictionary is not empty", () => {
    expect(basePathSet.size).toBeGreaterThan(0);
  });

  it.each(locales.filter(([name]) => name !== "en"))(
    "%s has exactly the same key set as en",
    (_name, dict) => {
      const paths = new Set(leafPaths(dict));
      expect([...paths].sort()).toEqual([...basePathSet].sort());
    }
  );

  it.each(locales)("%s has no empty leaf values", (_name, dict) => {
    leafPaths(dict).forEach((path) => {
      const parts = path.split(".");
      let current: unknown = dict;
      parts.forEach((part) => {
        current = (current as Record<string, unknown>)[part];
      });
      expect(typeof current).toBe("string");
      expect((current as string).trim().length).toBeGreaterThan(0);
    });
  });

  it("preserves {brand} placeholders in PWA strings", () => {
    locales.forEach(([_name, dict]) => {
      const pwa = dict.pwa as Record<string, string>;
      const pwaEn = (en as { pwa: Record<string, string> }).pwa;
      Object.keys(pwaEn).forEach((key) => {
        if (pwaEn[key].includes("{brand}")) {
          expect(pwa[key]).toContain("{brand}");
        }
      });
    });
  });
});
