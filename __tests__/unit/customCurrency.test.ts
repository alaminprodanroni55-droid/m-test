// __tests__/unit/customCurrency.test.ts
// Verifies the shared custom-currency validation and sanitisation rules used
// by the admin settings UI and the settings API route.

import {
  CURRENCY_PRESETS,
  MAX_CUSTOM_CURRENCIES,
  sanitizeCustomCurrencies,
  validateCustomCurrency,
} from "@/lib/currency-presets";

describe("validateCustomCurrency", () => {
  it("accepts a well-formed new currency and uppercases the code", () => {
    const result = validateCustomCurrency("myr", "RM", []);
    expect(result).toEqual({ ok: true, value: { code: "MYR", symbol: "RM" } });
  });

  it("rejects codes that cannot be ISO-4217", () => {
    expect(validateCustomCurrency("M1X", "RM", []).ok).toBe(false);
    expect(validateCustomCurrency("M", "RM", []).ok).toBe(false);
    expect(validateCustomCurrency("TOOLONGCODE", "RM", []).ok).toBe(false);
    expect(validateCustomCurrency("", "RM", []).ok).toBe(false);
  });

  it("rejects missing or oversized symbols", () => {
    expect(validateCustomCurrency("MYR", "", []).ok).toBe(false);
    expect(validateCustomCurrency("MYR", "12345678901", []).ok).toBe(false);
  });

  it("rejects duplicates against bundled presets", () => {
    expect(validateCustomCurrency("USD", "$", ["USD"]).ok).toBe(false);
  });

  it("rejects duplicates against already-added customs", () => {
    expect(validateCustomCurrency("MYR", "RM", ["MYR"]).ok).toBe(false);
  });

  it("enforces the custom currency cap", () => {
    const codes = Array.from(
      { length: MAX_CUSTOM_CURRENCIES },
      (_, i) =>
        String.fromCharCode(65 + (i % 26)) + String.fromCharCode(65 + (Math.floor(i / 26) % 26))
    );
    expect(validateCustomCurrency("MYR", "RM", codes).ok).toBe(false);
  });

  it("ships every bundled preset with a code, label and symbol", () => {
    expect(CURRENCY_PRESETS.length).toBeGreaterThanOrEqual(12);
    for (const preset of CURRENCY_PRESETS) {
      expect(preset.code).toMatch(/^[A-Z]{3}$/);
      expect(preset.label.length).toBeGreaterThan(0);
      expect(preset.symbol.length).toBeGreaterThan(0);
    }
  });
});

describe("sanitizeCustomCurrencies", () => {
  it("drops invalid and malformed entries", () => {
    expect(sanitizeCustomCurrencies(null)).toEqual([]);
    expect(sanitizeCustomCurrencies("nope")).toEqual([]);
    expect(
      sanitizeCustomCurrencies([
        { code: "MYR", symbol: "RM" },
        { code: "bad", symbol: "RM" },
        { code: "TOOLONGCODE", symbol: "RM" },
        { code: "OK", symbol: "" },
        { code: "M", symbol: "RM" },
        "junk",
        null,
      ])
    ).toEqual([
      { code: "MYR", symbol: "RM" },
      { code: "BAD", symbol: "RM" },
    ]);
  });

  it("de-duplicates against presets and within the payload", () => {
    expect(
      sanitizeCustomCurrencies([
        { code: "USD", symbol: "$" },
        { code: "MYR", symbol: "RM" },
        { code: "MYR", symbol: "RM" },
      ])
    ).toEqual([{ code: "MYR", symbol: "RM" }]);
  });

  it("caps the list at the maximum", () => {
    const raw = Array.from({ length: MAX_CUSTOM_CURRENCIES + 10 }, (_, i) => ({
      code:
        String.fromCharCode(65 + (i % 26)) + String.fromCharCode(65 + (Math.floor(i / 26) % 26)),
      symbol: "X",
    }));
    expect(sanitizeCustomCurrencies(raw)).toHaveLength(MAX_CUSTOM_CURRENCIES);
  });
});
