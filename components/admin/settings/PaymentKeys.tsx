// components/admin/settings/PaymentKeys.tsx
// Settings accordion block: payment gateway credentials (Stripe keys) so
// buyers connect live payments from the admin panel. Secret keys are
// encrypted server-side; only masked previews are ever returned.

"use client";

import React from "react";
import SettingsSection from "./SettingsSection";

export interface PaymentConfigState {
  stripePublishableKey: string;
  stripeSecretKey: string;
  stripeSecretKeyConfigured: boolean;
  stripeWebhookSecret: string;
  stripeWebhookSecretConfigured: boolean;
}

interface PaymentKeysSectionProps {
  open: boolean;
  onToggle: () => void;
  paymentConfig: PaymentConfigState;
  setPaymentConfig: React.Dispatch<React.SetStateAction<PaymentConfigState>>;
  onTestStripe: () => void;
  isTestingStripe: boolean;
  stripeTestResult: string;
}

const inputClass =
  "w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]";

export default function PaymentKeysSection({
  open,
  onToggle,
  paymentConfig,
  setPaymentConfig,
  onTestStripe,
  isTestingStripe,
  stripeTestResult,
}: PaymentKeysSectionProps) {
  const update = <K extends keyof PaymentConfigState>(key: K, value: PaymentConfigState[K]) =>
    setPaymentConfig((prev) => ({ ...prev, [key]: value }));

  return (
    <SettingsSection
      n={6}
      tag="Gateway Credentials"
      title="Payment Gateway API Keys (Stripe)"
      open={open}
      onToggle={onToggle}
    >
      <div className="space-y-3">
        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
            Publishable Key
          </label>
          <input
            type="text"
            value={paymentConfig.stripePublishableKey}
            onChange={(e) => update("stripePublishableKey", e.target.value)}
            placeholder="pk_test_... or pk_live_..."
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
            Secret Key {paymentConfig.stripeSecretKeyConfigured && <span className="text-[var(--gold)]">(saved — leave blank to keep)</span>}
          </label>
          <input
            type="password"
            value={paymentConfig.stripeSecretKey}
            onChange={(e) => update("stripeSecretKey", e.target.value)}
            placeholder={paymentConfig.stripeSecretKeyConfigured ? "••••••••" : "sk_test_... or sk_live_..."}
            autoComplete="new-password"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
            Webhook Signing Secret {paymentConfig.stripeWebhookSecretConfigured && <span className="text-[var(--gold)]">(saved — leave blank to keep)</span>}
          </label>
          <input
            type="password"
            value={paymentConfig.stripeWebhookSecret}
            onChange={(e) => update("stripeWebhookSecret", e.target.value)}
            placeholder={paymentConfig.stripeWebhookSecretConfigured ? "••••••••" : "whsec_..."}
            autoComplete="new-password"
            className={inputClass}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <button
            type="button"
            onClick={onTestStripe}
            disabled={isTestingStripe}
            className="px-5 py-2.5 border border-[var(--gold)] text-[var(--gold)] text-[9.5px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 active:scale-95 hover:bg-[var(--gold)] hover:text-black"
          >
            {isTestingStripe ? "Testing..." : "Test Connection"}
          </button>
          {stripeTestResult && (
            <span className={`text-[10px] font-bold ${stripeTestResult.startsWith("✅") ? "text-emerald-500" : "text-red-500"}`}>
              {stripeTestResult}
            </span>
          )}
        </div>
      </div>
    </SettingsSection>
  );
}
