// __tests__/unit/themeSettings.test.ts
// Unit tests for the shared theme sanitization helpers used by the
// theme-settings API route and the ThemeContext import flow.

import { isValidThemeColor, sanitizeThemeSettings, toHexColor } from "@/lib/theme-settings";
import { DEFAULT_THEME } from "@/types/theme";

describe("isValidThemeColor", () => {
  it("accepts 3, 4, 6 and 8 digit hex colors", () => {
    expect(isValidThemeColor("#C5A880")).toBe(true);
    expect(isValidThemeColor("#fff")).toBe(true);
    expect(isValidThemeColor("#ffff")).toBe(true);
    expect(isValidThemeColor("#c5a88000")).toBe(true);
    expect(isValidThemeColor("#FFFFFF")).toBe(true);
  });

  it("accepts rgb(), rgba(), hsl() and hsla() notation", () => {
    expect(isValidThemeColor("rgb(197, 168, 128)")).toBe(true);
    expect(isValidThemeColor("rgba(197, 168, 128, 0.5)")).toBe(true);
    expect(isValidThemeColor("hsl(38, 40%, 64%)")).toBe(true);
    expect(isValidThemeColor("hsla(38, 40%, 64%, 1)")).toBe(true);
  });

  it("accepts values with surrounding whitespace", () => {
    expect(isValidThemeColor("  #C5A880  ")).toBe(true);
  });

  it("rejects non-color strings", () => {
    expect(isValidThemeColor("red")).toBe(false);
    expect(isValidThemeColor("#####")).toBe(false);
    expect(isValidThemeColor("#12345")).toBe(false);
    expect(isValidThemeColor("#1234567")).toBe(false);
    expect(isValidThemeColor("")).toBe(false);
    expect(isValidThemeColor("rgb()")).toBe(false);
    expect(isValidThemeColor("javascript:alert(1)")).toBe(false);
  });

  it("rejects non-string values", () => {
    expect(isValidThemeColor(123)).toBe(false);
    expect(isValidThemeColor(null)).toBe(false);
    expect(isValidThemeColor(undefined)).toBe(false);
    expect(isValidThemeColor({})).toBe(false);
  });
});

describe("toHexColor", () => {
  it("passes 6-digit hex through", () => {
    expect(toHexColor("#AABBCC")).toBe("#AABBCC");
    expect(toHexColor("  #aabbcc ")).toBe("#aabbcc");
  });

  it("expands 3-digit hex to 6 digits", () => {
    expect(toHexColor("#ABC")).toBe("#AABBCC");
  });

  it("falls back to black for non-hex notations and invalid input", () => {
    expect(toHexColor("rgb(1, 2, 3)")).toBe("#000000");
    expect(toHexColor("red")).toBe("#000000");
    expect(toHexColor(123)).toBe("#000000");
    expect(toHexColor(null)).toBe("#000000");
  });
});

describe("sanitizeThemeSettings", () => {
  it("returns full defaults for non-object input", () => {
    expect(sanitizeThemeSettings(null)).toEqual(DEFAULT_THEME);
    expect(sanitizeThemeSettings("nope")).toEqual(DEFAULT_THEME);
    expect(sanitizeThemeSettings([1, 2])).toEqual(DEFAULT_THEME);
    expect(sanitizeThemeSettings(undefined)).toEqual(DEFAULT_THEME);
  });

  it("falls back to defaults for invalid colors", () => {
    const result = sanitizeThemeSettings({
      primaryColor: "not-a-color",
      secondaryColor: 42,
      accentColor: "#####",
    });
    expect(result.primaryColor).toBe(DEFAULT_THEME.primaryColor);
    expect(result.secondaryColor).toBe(DEFAULT_THEME.secondaryColor);
    expect(result.accentColor).toBe(DEFAULT_THEME.accentColor);
  });

  it("falls back to defaults for invalid enum values", () => {
    const result = sanitizeThemeSettings({
      layout: "mega-wide",
      headerStyle: "floating",
      buttonStyle: "blob",
      cardStyle: "glass",
    });
    expect(result.layout).toBe(DEFAULT_THEME.layout);
    expect(result.headerStyle).toBe(DEFAULT_THEME.headerStyle);
    expect(result.buttonStyle).toBe(DEFAULT_THEME.buttonStyle);
    expect(result.cardStyle).toBe(DEFAULT_THEME.cardStyle);
  });

  it("falls back to defaults for non-boolean toggles", () => {
    const result = sanitizeThemeSettings({
      enableDarkMode: "yes",
      enableBackToTop: 1,
      enableStickyHeader: null,
    });
    expect(result.enableDarkMode).toBe(DEFAULT_THEME.enableDarkMode);
    expect(result.enableBackToTop).toBe(DEFAULT_THEME.enableBackToTop);
    expect(result.enableStickyHeader).toBe(DEFAULT_THEME.enableStickyHeader);
  });

  it("falls back to the default font family for invalid fontFamily", () => {
    expect(sanitizeThemeSettings({ fontFamily: "x" }).fontFamily).toBe(DEFAULT_THEME.fontFamily);
    expect(sanitizeThemeSettings({ fontFamily: 123 }).fontFamily).toBe(DEFAULT_THEME.fontFamily);
    expect(sanitizeThemeSettings({ fontFamily: "a".repeat(121) }).fontFamily).toBe(DEFAULT_THEME.fontFamily);
  });

  it("keeps valid values and drops unknown keys", () => {
    const result = sanitizeThemeSettings({
      primaryColor: "#AABBCC",
      accentColor: "rgb(10, 20, 30)",
      fontFamily: "  'Playfair Display', serif  ",
      layout: "boxed",
      headerStyle: "sticky",
      buttonStyle: "pill",
      cardStyle: "elevated",
      enableDarkMode: true,
      enableBackToTop: false,
      enableStickyHeader: true,
      evilKey: "<script>alert(1)</script>",
      nested: { deep: true },
    });

    expect(result).toEqual({
      primaryColor: "#AABBCC",
      secondaryColor: DEFAULT_THEME.secondaryColor,
      accentColor: "rgb(10, 20, 30)",
      fontFamily: "'Playfair Display', serif",
      layout: "boxed",
      headerStyle: "sticky",
      buttonStyle: "pill",
      cardStyle: "elevated",
      enableDarkMode: true,
      enableBackToTop: false,
      enableStickyHeader: true,
    });
    expect(Object.keys(result)).not.toContain("evilKey");
    expect(Object.keys(result)).not.toContain("nested");
  });

  it("fills missing fields from defaults", () => {
    expect(sanitizeThemeSettings({})).toEqual(DEFAULT_THEME);
  });
});
