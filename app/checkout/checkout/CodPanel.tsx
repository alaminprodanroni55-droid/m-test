// app/checkout/checkout/CodPanel.tsx
// Cash on delivery notice panel.
"use client";

import React from "react";
import { Truck } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";

export default function CodPanel() {
  const { t } = useTranslation();

  return (
                    <div className="p-4 bg-[var(--bg)]/60 border border-[var(--border)] rounded-2xl flex items-start gap-3">
                      <Truck size={16} className="text-[var(--gold)] shrink-0 mt-0.5" />
                      <p className="text-xs text-[var(--muted)] leading-relaxed font-light">
                        {t("checkout.cod.desc", "Payment collected securely upon delivery at your doorstep.")}
                      </p>
                    </div>
  );
}
