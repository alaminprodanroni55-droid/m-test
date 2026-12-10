// lib/currency-presets.ts
//
// Single source of truth for the bundled ISO currency presets and the
// validation rules for buyer-defined custom currencies. Pure logic — no
// React, no Prisma — so both the admin UI, the settings API route and the
// unit tests share exactly one implementation.

export interface CurrencyPreset {
  code: string;
  label: string;
  symbol: string;
}

export const CURRENCY_PRESETS: CurrencyPreset[] = [
  { code: "USD", label: "US Dollar", symbol: "$" },
  { code: "EUR", label: "Euro", symbol: "€" },
  { code: "GBP", label: "British Pound", symbol: "£" },
  { code: "BDT", label: "Bangladeshi Taka", symbol: "৳" },
  { code: "INR", label: "Indian Rupee", symbol: "₹" },
  { code: "AED", label: "UAE Dirham", symbol: "د.إ" },
  { code: "SAR", label: "Saudi Riyal", symbol: "﷼" },
  { code: "CAD", label: "Canadian Dollar", symbol: "$" },
  { code: "AUD", label: "Australian Dollar", symbol: "$" },
  { code: "SGD", label: "Singapore Dollar", symbol: "$" },
  { code: "JPY", label: "Japanese Yen", symbol: "¥" },
  { code: "KWD", label: "Kuwaiti Dinar", symbol: "KD" },
];

export const MAX_CUSTOM_CURRENCIES = 50;

export interface CustomCurrency {
  code: string;
  symbol: string;
}

export type CustomCurrencyResult =
  | { ok: true; value: CustomCurrency }
  | { ok: false; error: string };

// Validates a buyer-defined currency. Codes must look like ISO-4217
// (2-5 uppercase letters), symbols stay short enough for price templates,
// and duplicates against the presets or already-added customs are rejected.
export function validateCustomCurrency(
  rawCode: string,
  rawSymbol: string,
  existingCodes: string[]
): CustomCurrencyResult {
  const code = (rawCode || "").trim().toUpperCase();
  const symbol = (rawSymbol || "").trim();

  if (!/^[A-Z]{2,5}$/.test(code)) {
    return { ok: false, error: "Currency code must be 2-5 letters (A-Z), e.g. MYR." };
  }

  if (!symbol) {
    return { ok: false, error: "Currency symbol is required, e.g. RM." };
  }

  if (symbol.length > 10) {
    return { ok: false, error: "Currency symbol must be 10 characters or fewer." };
  }

  if (existingCodes.includes(code)) {
    return { ok: false, error: `${code} is already available (preset or custom).` };
  }

  if (existingCodes.length >= MAX_CUSTOM_CURRENCIES) {
    return { ok: false, error: `A maximum of ${MAX_CUSTOM_CURRENCIES} custom currencies is allowed.` };
  }

  return { ok: true, value: { code, symbol } };
}

// Normalises arbitrary persisted JSON into a safe CustomCurrency list.
// Invalid entries are dropped instead of breaking the storefront.
export function sanitizeCustomCurrencies(raw: unknown): CustomCurrency[] {
  if (!Array.isArray(raw)) return [];

  const seen = new Set<string>(CURRENCY_PRESETS.map((p) => p.code));
  const result: CustomCurrency[] = [];

  for (const entry of raw) {
    if (typeof entry !== "object" || entry === null) continue;
    const record = entry as Record<string, unknown>;
    const code = String(record.code ?? "").trim().toUpperCase();
    const symbol = String(record.symbol ?? "").trim();

    if (!/^[A-Z]{2,5}$/.test(code) || !symbol || symbol.length > 10) continue;
    if (seen.has(code)) continue;

    seen.add(code);
    result.push({ code, symbol });
    if (result.length >= MAX_CUSTOM_CURRENCIES) break;
  }

  return result;
}
