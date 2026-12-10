"use client";

// Per-section hook for the currency block. It owns the display currency and
// conversion settings state, their hydration from the stored settings and
// the payload slice submitted to /api/admin/settings. Also manages
// buyer-defined custom currencies; lib/currency-presets.ts holds the shared
// validation rules used here and by the settings API route.

import { useCallback, useEffect, useMemo, useState } from "react";

import type { CustomCurrency, StoreSettings } from "@/types/ecommerce";
import {
  CURRENCY_PRESETS,
  sanitizeCustomCurrencies,
  validateCustomCurrency,
} from "@/lib/currency-presets";

export function useCurrencySettings(storeSettings: StoreSettings | null) {
  const [currencyCode, setCurrencyCode] = useState("USD");
  const [autoConvertRates, setAutoConvertRates] = useState(true);
  const [customCurrencies, setCustomCurrencies] = useState<CustomCurrency[]>([]);

  useEffect(() => {
    if (!storeSettings) return;
    setCurrencyCode(storeSettings.currencyCode || "USD");
    setAutoConvertRates(storeSettings.autoConvertRates !== false);
    setCustomCurrencies(sanitizeCustomCurrencies(storeSettings.customCurrencies));
  }, [storeSettings]);

  // Every code the currency selector may show: bundled presets first, then
  // the buyer's custom additions.
  const knownCodes = useMemo(
    () => [...CURRENCY_PRESETS.map((p) => p.code), ...customCurrencies.map((c) => c.code)],
    [customCurrencies]
  );

  // Validates and appends a custom currency. Activation (code + symbol)
  // stays with the parent, which owns the symbol state shared by several
  // settings sections.
  const addCustomCurrency = useCallback(
    (rawCode: string, rawSymbol: string): { ok: boolean; error?: string } => {
      const result = validateCustomCurrency(rawCode, rawSymbol, knownCodes);
      if (!result.ok) return result;
      setCustomCurrencies((prev) => [...prev, result.value]);
      return { ok: true };
    },
    [knownCodes]
  );

  // Removes a custom currency. The active currency is protected so the
  // storefront never falls back to a stale symbol mid-session.
  const removeCustomCurrency = useCallback(
    (code: string): { ok: boolean; error?: string } => {
      if (currencyCode === code) {
        return { ok: false, error: `${code} is the active currency. Switch away from it before removing.` };
      }
      setCustomCurrencies((prev) => prev.filter((c) => c.code !== code));
      return { ok: true };
    },
    [currencyCode]
  );

  const currencyPayload = {
    currencyCode,
    autoConvertRates,
    customCurrencies,
  };

  return {
    currencyCode,
    setCurrencyCode,
    autoConvertRates,
    setAutoConvertRates,
    customCurrencies,
    addCustomCurrency,
    removeCustomCurrency,
    currencyPayload,
  };
}
