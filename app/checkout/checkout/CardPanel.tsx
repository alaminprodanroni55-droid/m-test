// app/checkout/checkout/CardPanel.tsx
// Card / online payment info panel (Stripe redirect notice + admin
// configured supported channels text).
"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { useProducts } from "@/context/ProductsContext";
import { localizeText } from "@/lib/i18n-content";

export default function CardPanel() {
  const { t, language } = useTranslation();
  const { storeSettings } = useProducts();

  return (
                    <div className="p-4.5 bg-[var(--bg)]/70 border border-[var(--gold)]/30 rounded-2xl space-y-2.5 text-left animate-fadein">
                      <div className="flex items-start gap-3">
                        <ShieldCheck size={18} className="text-[var(--gold)] shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold block">
                            {t("checkout.card.sslTitle", "256-Bit SSL Encrypted Checkout")}
                          </span>
                          <p className="text-[11px] text-[var(--muted)] leading-relaxed font-light">
                            {t("checkout.card.redirectDesc", "You will be redirected to the secure payment portal to complete your transaction.")}
                          </p>
                        </div>
                      </div>

                      {/* Channels configured by admin (Visa/MC/PayPal/etc.) */}
                      <div className="p-2.5 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl flex items-center gap-2">
                        <span className="text-[8px] uppercase tracking-widest font-extrabold text-[var(--gold)] shrink-0">
                          {t("checkout.card.supported", "Supported:")}
                        </span>
                        <p className="text-[10px] font-mono text-[var(--text)] font-semibold leading-tight">
                          {localizeText(
                            storeSettings,
                            language,
                            "onlinePaymentMethodsText",
                            storeSettings?.onlinePaymentMethodsText || "Visa, Mastercard, Amex, PayPal, Apple Pay, Google Pay"
                          )}
                        </p>
                      </div>
                    </div>
  );
}
