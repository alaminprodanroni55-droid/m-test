// __tests__/unit/customLanguages.test.ts
// Verifies the shared custom-language validation and sanitisation rules used
// by the admin settings UI, the settings API payload and the storefront
// language registry.

import {
  MAX_CUSTOM_LANGUAGES,
  sanitizeCustomLanguages,
  validateCustomLanguage,
  adminTranslationLanguages,
  ADMIN_TRANSLATION_BUILT_INS,
} from "@/lib/custom-languages";

describe("validateCustomLanguage", () => {
  it("accepts a well-formed language and applies defaults", () => {
    const result = validateCustomLanguage("ES", "Español", "", "ltr", []);
    expect(result).toEqual({
      ok: true,
      value: { code: "es", label: "Español", flag: "🌐", dir: "ltr" },
    });
  });

  it("keeps an explicit flag and RTL direction", () => {
    const result = validateCustomLanguage("fa", "فارسی", "🇮🇷", "rtl", []);
    expect(result).toEqual({
      ok: true,
      value: { code: "fa", label: "فارسی", flag: "🇮🇷", dir: "rtl" },
    });
  });

  it("rejects malformed codes", () => {
    expect(validateCustomLanguage("E", "English", "", "ltr", []).ok).toBe(false);
    expect(validateCustomLanguage("TOOLONGCODE", "X", "", "ltr", []).ok).toBe(false);
    expect(validateCustomLanguage("e1", "X", "", "ltr", []).ok).toBe(false);
    expect(validateCustomLanguage("", "X", "", "ltr", []).ok).toBe(false);
  });

  it("rejects built-in and duplicate codes", () => {
    expect(validateCustomLanguage("en", "English", "", "ltr", []).ok).toBe(false);
    expect(validateCustomLanguage("es", "Español", "", "ltr", ["es"]).ok).toBe(false);
  });

  it("rejects missing or oversized labels", () => {
    expect(validateCustomLanguage("es", "", "", "ltr", []).ok).toBe(false);
    expect(validateCustomLanguage("es", "x".repeat(41), "", "ltr", []).ok).toBe(false);
  });

  it("enforces the custom language cap", () => {
    const codes = Array.from(
      { length: MAX_CUSTOM_LANGUAGES },
      (_, i) =>
        String.fromCharCode(97 + (i % 26)) + String.fromCharCode(97 + (Math.floor(i / 26) % 26))
    );
    expect(validateCustomLanguage("es", "Español", "", "ltr", codes).ok).toBe(false);
  });
});

describe("sanitizeCustomLanguages", () => {
  it("drops invalid and malformed entries", () => {
    expect(sanitizeCustomLanguages(null)).toEqual([]);
    expect(sanitizeCustomLanguages(42)).toEqual([]);
    expect(
      sanitizeCustomLanguages([
        { code: "es", label: "Español" },
        { code: "BAD", label: "X" },
        { code: "en", label: "English" },
        { code: "es", label: "Español" },
        "junk",
      ])
    ).toEqual([
      { code: "es", label: "Español", flag: "🌐", dir: "ltr" },
      { code: "bad", label: "X", flag: "🌐", dir: "ltr" },
    ]);
  });

  it("caps the list at the maximum", () => {
    const raw = Array.from({ length: MAX_CUSTOM_LANGUAGES + 10 }, (_, i) => ({
      code:
        String.fromCharCode(97 + (i % 26)) + String.fromCharCode(97 + (Math.floor(i / 26) % 26)),
      label: `Lang ${i}`,
    }));
    expect(sanitizeCustomLanguages(raw)).toHaveLength(MAX_CUSTOM_LANGUAGES);
  });
})
describe("adminTranslationLanguages", () => {
  it("always leads with the built-in bn/ar translation languages", () => {
    const list = adminTranslationLanguages(null);

    expect(list.slice(0, 2)).toEqual(ADMIN_TRANSLATION_BUILT_INS);
    expect(list.map((l) => l.code)).toEqual(["bn", "ar"]);
  });

  it("appends configured custom languages after the built-ins", () => {
    const list = adminTranslationLanguages({
      customLanguages: [
        { code: "hi", label: "Hindi", flag: "\ud83c\uddee\ud83c\uddf3", dir: "ltr" },
      ],
    });

    expect(list.map((l) => l.code)).toEqual(["bn", "ar", "hi"]);
    expect(list[2]).toEqual({ code: "hi", label: "Hindi", flag: "\ud83c\uddee\ud83c\uddf3", dir: "ltr" });
  });

  it("neutralizes malformed settings so translation tabs never crash", () => {
    const list = adminTranslationLanguages({ customLanguages: [{ code: "EN" }, 42, "x"] });

    expect(list.map((l) => l.code)).toEqual(["bn", "ar"]);
  });

  it("keeps the built-in Arabic direction so renamed/edited settings cannot break RTL", () => {
    const arabic = adminTranslationLanguages(null).find((l) => l.code === "ar");

    expect(arabic?.dir).toBe("rtl");
  });
});
