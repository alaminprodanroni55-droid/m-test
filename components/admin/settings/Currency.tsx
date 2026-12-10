// components/admin/settings/Currency.tsx
// Settings accordion block 2: Global Currency & Live Forex Auto-Conversion.
// Bundled ISO presets plus buyer-defined custom currencies, so any currency
// can be offered without touching code.
"use client";

import React, { useState } from "react";
import { Plus, Trash2, Check } from "lucide-react";
import SettingsSection from "./SettingsSection";
import { CURRENCY_PRESETS } from "@/lib/currency-presets";
import type { CustomCurrency } from "@/types/ecommerce";

interface CurrencySectionProps {
  open: boolean;
  onToggle: () => void;
  currencyCode: string;
  setCurrencyCode: (val: string) => void;
  currencySymbol: string;
  setCurrencySymbol: (val: string) => void;
  autoConvertRates: boolean;
  setAutoConvertRates: (val: boolean) => void;
  customCurrencies: CustomCurrency[];
  addCustomCurrency: (code: string, symbol: string) => { ok: boolean; error?: string };
  removeCustomCurrency: (code: string) => { ok: boolean; error?: string };
}

const inputClass =
  "w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3.5 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]";

export default function CurrencySection({
  open,
  onToggle,
  currencyCode,
  setCurrencyCode,
  currencySymbol,
  setCurrencySymbol,
  autoConvertRates,
  setAutoConvertRates,
  customCurrencies,
  addCustomCurrency,
  removeCustomCurrency,
}: CurrencySectionProps) {
  const [newCode, setNewCode] = useState("");
  const [newSymbol, setNewSymbol] = useState("");
  const [actionError, setActionError] = useState("");

  const isPreset = CURRENCY_PRESETS.some((p) => p.code === currencyCode);
  const activeCustom = customCurrencies.find((c) => c.code === currencyCode);

  const handleAdd = () => {
    setActionError("");
    const result = addCustomCurrency(newCode, newSymbol);
    if (!result.ok) {
      setActionError(result.error || "Could not add this currency.");
      return;
    }
    setCurrencyCode(newCode.trim().toUpperCase());
    setCurrencySymbol(newSymbol.trim());
    setNewCode("");
    setNewSymbol("");
  };

  const handleRemove = (code: string) => {
    setActionError("");
    const result = removeCustomCurrency(code);
    if (!result.ok) setActionError(result.error || "Could not remove this currency.");
  };

  return (
    <SettingsSection
      n={2}
      tag="Financial Protocol"
      title="Global Currency & Live Forex Auto-Conversion"
      tagClass="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block"
      open={open}
      onToggle={onToggle}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-[var(--bg)]/40 border border-[var(--border)] rounded-2xl">
        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-2">
            Store Active Currency (ISO Code)
          </label>
          <select
            value={currencyCode}
            onChange={(e) => {
              const next = e.target.value;
              setCurrencyCode(next);
              const preset = CURRENCY_PRESETS.find((p) => p.code === next);
              if (preset) setCurrencySymbol(preset.symbol);
            }}
            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3.5 py-3 text-xs text-[var(--text)] font-mono font-bold focus:outline-none focus:border-[var(--gold)] cursor-pointer"
          >
            <optgroup label="Bundled ISO Presets">
              {CURRENCY_PRESETS.map((preset) => (
                <option key={preset.code} value={preset.code}>
                  {preset.code} - {preset.label} ({preset.symbol})
                </option>
              ))}
            </optgroup>
            {customCurrencies.length > 0 && (
              <optgroup label="Custom Currencies">
                {customCurrencies.map((currency) => (
                  <option key={currency.code} value={currency.code}>
                    {currency.code} - Custom ({currency.symbol})
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
            Display Currency Symbol
          </label>
          <input
            type="text"
            required
            value={currencySymbol}
            onChange={(e) => setCurrencySymbol(e.target.value)}
            placeholder="e.g. $, ৳, €, د.إ"
            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3.5 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-bold font-mono"
          />
        </div>

        <div className="flex flex-col justify-center gap-1.5 pt-2 sm:pt-0">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold uppercase tracking-wider text-[var(--text)] select-none">
            <input
              type="checkbox"
              checked={autoConvertRates}
              onChange={(e) => setAutoConvertRates(e.target.checked)}
              className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
            />
            <span>Live Forex Auto-Convert</span>
          </label>
          <p className="text-[9px] text-[var(--muted)] font-light leading-relaxed">
            When checked, base USD prices automatically convert to the day&apos;s live {currencyCode} exchange rate on Stripe checkout.
          </p>
          {activeCustom && (
            <p className="text-[9px] text-amber-500 font-light leading-relaxed">
              Custom currency active: confirm your Stripe account supports the {currencyCode} ISO code, otherwise disable auto-convert.
            </p>
          )}
        </div>
      </div>

      {/* Custom currency manager */}
      <div className="mt-4 p-4 border border-[var(--border)] rounded-2xl bg-[var(--bg)]/20">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h4 className="text-[10px] uppercase tracking-widest text-[var(--gold)] font-bold">
              Custom Currencies
            </h4>
            <p className="text-[9px] text-[var(--muted)] font-light mt-0.5">
              Add any currency beyond the bundled presets. Use an ISO-4217 code (e.g. MYR) so Stripe checkout resolves correctly.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-start">
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value.toUpperCase())}
            placeholder="Code (e.g. MYR)"
            maxLength={5}
            className={inputClass + " font-mono font-bold"}
          />
          <input
            type="text"
            value={newSymbol}
            onChange={(e) => setNewSymbol(e.target.value)}
            placeholder="Symbol (e.g. RM)"
            maxLength={10}
            className={inputClass + " font-mono font-bold"}
          />
          <button
            type="button"
            onClick={handleAdd}
            disabled={!newCode.trim() || !newSymbol.trim()}
            className="h-[42px] px-4 inline-flex items-center justify-center gap-1.5 bg-[var(--gold)] text-black text-[9px] uppercase tracking-widest font-bold rounded-xl hover:opacity-85 transition-opacity cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Plus size={13} /> Add &amp; Activate
          </button>
        </div>

        {actionError && (
          <p className="mt-2 text-[10px] text-red-500 font-semibold">{actionError}</p>
        )}

        {customCurrencies.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {customCurrencies.map((currency) => (
              <span
                key={currency.code}
                className={`inline-flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-full border text-[10px] font-mono font-bold transition-colors ${
                  currency.code === currencyCode
                    ? "border-[var(--gold)]/50 bg-[var(--gold)]/10 text-[var(--gold)]"
                    : "border-[var(--border)] text-[var(--text)]"
                }`}
              >
                {currency.code} · {currency.symbol}
                {currency.code === currencyCode ? (
                  <Check size={12} className="text-[var(--gold)]" />
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrencyCode(currency.code);
                        setCurrencySymbol(currency.symbol);
                      }}
                      className="text-[8px] uppercase tracking-wider text-[var(--muted)] hover:text-[var(--gold)] font-sans font-bold cursor-pointer"
                      title={`Activate ${currency.code}`}
                    >
                      Set Active
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(currency.code)}
                      className="p-1 rounded-full text-red-500 hover:bg-red-500/10 cursor-pointer transition-colors"
                      title={`Remove ${currency.code}`}
                    >
                      <Trash2 size={11} />
                    </button>
                  </>
                )}
              </span>
            ))}
          </div>
        )}
      </div>
    </SettingsSection>
  );
}
