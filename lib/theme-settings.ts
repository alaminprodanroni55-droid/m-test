// lib/theme-settings.ts
// Shared sanitization for the admin-managed theme configuration. Both the
// import flow in ThemeContext and the theme-settings API route validate
// through these helpers so the database can never hold a theme payload the
// storefront renderer cannot apply safely.

import type { ThemeSettings } from "@/types/theme";
import { DEFAULT_THEME } from "@/types/theme";

// Accepts hex (#RGB/#RGBA/#RRGGBB/#RRGGBBAA) or rgb()/rgba()/hsl()/hsla()
// notation — the formats the color picker and manual entry can produce.
export function isValidThemeColor(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const color = value.trim();
  if (color.length < 3 || color.length > 40) return false;
  if (/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color)) return true;
  return /^(rgba?|hsla?)\(\s*[\d.]+%?\s*,\s*[\d.]+%?\s*,\s*[\d.]+%?\s*(,\s*[\d.]+\s*)?\)$/i.test(color);
}

// Normalizes any accepted color notation to a 6-digit hex string suitable
// for the native color input; falls back to black for non-hex values.
export function toHexColor(value: unknown): string {
  if (typeof value !== "string") return "#000000";
  const color = value.trim();
  const hex6 = /^#([0-9a-f]{6})$/i.exec(color);
  if (hex6) return `#${hex6[1]}`;
  const hex3 = /^#([0-9a-f]{3})$/i.exec(color);
  if (hex3) return `#${hex3[1].split("").map((c) => c + c).join("")}`;
  return "#000000";
}

function colorOr(value: unknown, fallback: string): string {
  return isValidThemeColor(value) ? (value as string).trim() : fallback;
}

function boolOr(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function enumOr<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

// Validates a theme payload field-by-field, falling back to defaults for any
// invalid or missing value and dropping unknown keys entirely.
export function sanitizeThemeSettings(input: unknown): ThemeSettings {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ...DEFAULT_THEME };
  }
  const parsed = input as Record<string, unknown>;
  return {
    primaryColor: colorOr(parsed.primaryColor, DEFAULT_THEME.primaryColor),
    secondaryColor: colorOr(parsed.secondaryColor, DEFAULT_THEME.secondaryColor),
    accentColor: colorOr(parsed.accentColor, DEFAULT_THEME.accentColor),
    fontFamily:
      typeof parsed.fontFamily === "string" && parsed.fontFamily.trim().length >= 3 && parsed.fontFamily.length <= 120
        ? parsed.fontFamily.trim()
        : DEFAULT_THEME.fontFamily,
    layout: enumOr(parsed.layout, ["full-width", "boxed"] as const, DEFAULT_THEME.layout),
    headerStyle: enumOr(parsed.headerStyle, ["default", "overlay", "sticky"] as const, DEFAULT_THEME.headerStyle),
    buttonStyle: enumOr(parsed.buttonStyle, ["rounded", "square", "pill"] as const, DEFAULT_THEME.buttonStyle),
    cardStyle: enumOr(parsed.cardStyle, ["shadow", "border", "elevated"] as const, DEFAULT_THEME.cardStyle),
    enableDarkMode: boolOr(parsed.enableDarkMode, DEFAULT_THEME.enableDarkMode),
    enableBackToTop: boolOr(parsed.enableBackToTop, DEFAULT_THEME.enableBackToTop),
    enableStickyHeader: boolOr(parsed.enableStickyHeader, DEFAULT_THEME.enableStickyHeader),
  };
}
