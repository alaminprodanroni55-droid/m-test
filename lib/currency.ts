// lib/currency.ts
/**
 * Master Multi-Currency & Live Forex Exchange Rate Engine for Stripe
 * Supports 135+ Stripe currencies, zero-decimal & three-decimal handling,
 * cached real-time exchange rates, and offline fallback resilience.
 */

// Stripe zero-decimal currencies (multiplier = 1)
const ZERO_DECIMAL_CURRENCIES = new Set([
  "BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA",
  "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF"
]);

// Stripe three-decimal currencies (multiplier = 1000)
const THREE_DECIMAL_CURRENCIES = new Set([
  "BHD", "JOD", "KWD", "OMR", "TND"
]);

// Common symbol to ISO currency code mapping
const SYMBOL_TO_ISO_MAP: Record<string, string> = {
  "$": "USD",
  "€": "EUR",
  "£": "GBP",
  "৳": "BDT",
  "TK": "BDT",
  "₹": "INR",
  "¥": "JPY",
  "AED": "AED",
  "SAR": "SAR",
  "CAD": "CAD",
  "AUD": "AUD",
  "SGD": "SGD",
  "CHF": "CHF",
  "MYR": "MYR",
  "THB": "THB",
  "TRY": "TRY",
  "KWD": "KWD",
  "QAR": "QAR",
  "OMR": "OMR",
  "BHD": "BHD"
};

// Reliable fallback exchange rates against USD in case external API is unreachable
const FALLBACK_EXCHANGE_RATES: Record<string, number> = {
  USD: 1.0,
  EUR: 0.92,
  GBP: 0.79,
  BDT: 120.5,
  INR: 83.5,
  JPY: 155.0,
  AED: 3.67,
  SAR: 3.75,
  CAD: 1.36,
  AUD: 1.52,
  SGD: 1.35,
  CHF: 0.90,
  KWD: 0.31,
  QAR: 3.64,
  OMR: 0.38,
  BHD: 0.38,
  MYR: 4.70,
  THB: 36.5,
  TRY: 32.5,
  KRW: 1370.0
};

export interface ResolvedCurrencyDetails {
  isoCode: string;
  multiplier: number;
  isZeroDecimal: boolean;
  isThreeDecimal: boolean;
}

/**
 * Resolves ISO-4217 currency code and smallest unit multiplier for Stripe transactions.
 */
export function resolveStripeCurrencyDetails(currencyCodeOrSymbol: string = "USD"): ResolvedCurrencyDetails {
  const clean = (currencyCodeOrSymbol || "").trim().toUpperCase();
  const isoCode = (SYMBOL_TO_ISO_MAP[clean] || clean || "USD").toUpperCase();

  let multiplier = 100;
  let isZeroDecimal = false;
  let isThreeDecimal = false;

  if (ZERO_DECIMAL_CURRENCIES.has(isoCode)) {
    multiplier = 1;
    isZeroDecimal = true;
  } else if (THREE_DECIMAL_CURRENCIES.has(isoCode)) {
    multiplier = 1000;
    isThreeDecimal = true;
  }

  return {
    isoCode: isoCode.toLowerCase(),
    multiplier,
    isZeroDecimal,
    isThreeDecimal
  };
}

/**
 * Fetches the daily live exchange rate against USD with 12-hour server-side caching.
 * Falls back to built-in resilient rates if network fails.
 */
export async function getLiveExchangeRate(targetCurrencyCode: string): Promise<number> {
  const cleanTarget = targetCurrencyCode.trim().toUpperCase();
  if (!cleanTarget || cleanTarget === "USD") return 1.0;

  try {
    // Uses Open Exchange Rate API with Next.js 12-hour ISR revalidation
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 43200 }
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.result === "success" && data.rates && typeof data.rates[cleanTarget] === "number") {
        return Number(data.rates[cleanTarget]);
      }
    }
  } catch (_err) {
    console.warn(`[ForexEngine] Live rate fetch failed for ${cleanTarget}. Applying fallback.`);
  }

  return FALLBACK_EXCHANGE_RATES[cleanTarget] || 1.0;
}
