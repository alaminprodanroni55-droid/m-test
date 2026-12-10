// app/checkout/checkout/ContactStep.tsx
// Step 1 card: customer email & contact phone.
"use client";

import React from "react";
import { useTranslation } from "@/context/LanguageContext";
import { useCheckoutStore } from "@/stores/useCheckoutStore";
import { inputClass, labelClass } from "./formStyles";

interface ContactStepProps {
  handleNextStep: (current: 1 | 2) => void;
}

export default function ContactStep({ handleNextStep }: ContactStepProps) {
  const { t } = useTranslation();
  const { step, setStep, email, phone, setEmail, setPhone } = useCheckoutStore();

  return (
            <div className={`bg-[var(--card-bg)] p-6 md:p-8 rounded-3xl border transition-all duration-300 ${
              step === 1 ? "border-[var(--gold)]/60 shadow-md" : "border-[var(--border)] opacity-80"
            }`}>
              <button onClick={() => setStep(1)} type="button" className="w-full flex justify-between items-center text-left focus:outline-none cursor-pointer">
                <div className="space-y-0.5">
                  <h3 className="font-serif text-sm md:text-base text-[var(--text)] font-semibold flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${step >= 1 ? "bg-[var(--gold)]" : "bg-[var(--border)]"}`} />
                    {t("checkout.step1.title", "1. Customer Information")}
                  </h3>
                  {step > 1 && email && (
                    <span className="text-[10px] text-[var(--gold)] font-mono block pl-4">
                      ✓ {email} · {phone}
                    </span>
                  )}
                </div>
                {step > 1 && (
                  <span className="text-[9px] uppercase font-bold text-[var(--gold)] hover:underline">
                    {t("checkout.edit", "Edit ➔")}
                  </span>
                )}
              </button>

              {step === 1 && (
                <div className="flex flex-col gap-4 mt-6 animate-fadein">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>{t("checkout.labels.email", "Email Address")}</label>
                      <input 
                        type="email" 
                        required 
                        value={email} 
                        onChange={(e) => setEmail(e.target.value)} 
                        placeholder="patron@example.com" 
                        className={inputClass} 
                      />
                    </div>
                    <div>
                      <label className={labelClass}>{t("checkout.labels.phone", "Contact Phone")}</label>
                      <input 
                        type="tel" 
                        required 
                        value={phone} 
                        onChange={(e) => setPhone(e.target.value)} 
                        placeholder="+1 (555) 000-0000" 
                        className={inputClass} 
                      />
                    </div>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => handleNextStep(1)} 
                    className="mt-4 py-3.5 bg-[var(--gold)] text-black hover:bg-white font-sans text-[10px] font-bold tracking-widest uppercase rounded-xl w-full sm:w-fit px-8 cursor-pointer ml-auto shadow-md transition-all active:scale-95"
                  >
                    {t("checkout.buttons.continueShipping", "Continue to Shipping ➔")}
                  </button>
                </div>
              )}
            </div>
  );
}
