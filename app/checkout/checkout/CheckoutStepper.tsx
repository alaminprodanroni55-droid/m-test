// app/checkout/checkout/CheckoutStepper.tsx
// The Details / Shipping / Payment progress indicator above the form.
"use client";

import React from "react";
import { useTranslation } from "@/context/LanguageContext";
import { useCheckoutStore } from "@/stores/useCheckoutStore";

export default function CheckoutStepper() {
  const { t } = useTranslation();
  const { step } = useCheckoutStore();

  return (
            <div className="flex items-center justify-between mb-2 select-none font-sans text-xs bg-[var(--card-bg)] border border-[var(--border)] p-4 rounded-2xl shadow-sm">
              {[
                { number: 1, label: t("checkout.steps.details", "Details") },
                { number: 2, label: t("checkout.steps.shipping", "Shipping") },
                { number: 3, label: t("checkout.steps.payment", "Payment") },
              ].map((s, idx) => (
                <div key={s.number} className="flex items-center gap-2 flex-1 justify-center last:flex-none">
                  {idx > 0 && <div className={`hidden sm:block flex-1 h-[1.5px] mx-4 ${step >= s.number ? "bg-[var(--gold)]" : "bg-[var(--border)]"}`} />}
                  <div className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border transition-colors ${
                      step >= s.number ? "bg-[var(--gold)] border-[var(--gold)] text-black" : "border-[var(--border)] text-[var(--muted)]"
                    }`}>
                      {step > s.number ? "✓" : s.number}
                    </div>
                    <span className={`text-[9px] uppercase tracking-widest font-semibold ${step >= s.number ? "text-[var(--text)]" : "text-[var(--muted)]"}`}>
                      {s.label}
                    </span>
                  </div>
                </div>
              ))}
            </div>
  );
}
