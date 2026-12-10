// app/checkout/checkout/PaymentStep.tsx
// Step 3 form: payment method picker, the active payment panel
// (card / BNPL / MFS / bank wire / COD) and the submit footer.

"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { ExternalLink } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { useCheckoutStore, type CheckoutPaymentMethod } from "@/stores/useCheckoutStore";
import CardPanel from "./CardPanel";
import BnplPanel from "./BnplPanel";
import MfsPanel from "./MfsPanel";
import BankWirePanel from "./BankWirePanel";
import CodPanel from "./CodPanel";
import type { CardlessSplitMath } from "./types";

interface PaymentStepProps {
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  isSubmitting: boolean;
  availablePaymentOptions: { value: CheckoutPaymentMethod; icon: LucideIcon; label: string }[];
  isBnplEligible: boolean;
  availableEmiTenures: number[];
  cardlessSplitMath: CardlessSplitMath;
  pricingSummary: { totalAmount: number };
  currency: string;
  whatsappNumber: string;
  triggerHaptic: () => void;
}

export default function PaymentStep({
  onSubmit,
  isSubmitting,
  availablePaymentOptions,
  isBnplEligible,
  availableEmiTenures,
  cardlessSplitMath,
  pricingSummary,
  currency,
  whatsappNumber,
  triggerHaptic,
}: PaymentStepProps) {
  const { t } = useTranslation();
  const { step, setStep, paymentMethod, setPaymentMethod } = useCheckoutStore();

  if (step !== 3) return null;

  // Static class map — Tailwind's JIT cannot generate interpolated classes,
  // so every variant must appear as a complete literal in the source.
  const optionCount = availablePaymentOptions.length;
  const gridColsClass = optionCount >= 4 ? "sm:grid-cols-4" : optionCount === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2";

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 mt-6 animate-fadein text-left">
                  {/* Method picker — options are built from admin toggles
                      and the BNPL eligibility analysis. */}
                  <div className={`grid grid-cols-2 ${gridColsClass} gap-2 mb-2`}>
                    {availablePaymentOptions.map(({ value, icon: Icon, label }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => { triggerHaptic(); setPaymentMethod(value); }}
                        className={`p-3 border rounded-xl flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all ${
                          paymentMethod === value 
                            ? "border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)] font-black shadow-sm scale-105" 
                            : "border-[var(--border)] text-[var(--text)]/60 bg-[var(--bg)] hover:border-[var(--gold)]/40"
                        }`}
                      >
                        <Icon size={16} className={value === "bnpl" ? "text-[var(--gold)] animate-pulse" : ""} />
                        <span className="text-[8.5px] uppercase tracking-wider font-bold text-center truncate w-full">
                          {label}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Card / online payment info panel */}
                  {paymentMethod === "card" && (
<CardPanel />
                  )}

                  {/* BNPL: auto card EMI or cardless split */}
                  {paymentMethod === "bnpl" && isBnplEligible && (
<BnplPanel currency={currency} availableEmiTenures={availableEmiTenures} cardlessSplitMath={cardlessSplitMath} pricingSummary={pricingSummary} whatsappNumber={whatsappNumber} triggerHaptic={triggerHaptic} />
                  )}

                  {/* MFS gateway picker with 1-click copy */}
                  {paymentMethod === "mfs" && (
<MfsPanel triggerHaptic={triggerHaptic} />
                  )}

                  {paymentMethod === "bank" && (
<BankWirePanel triggerHaptic={triggerHaptic} />
                  )}

                  {paymentMethod === "cod" && (
<CodPanel />
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mt-6 border-t border-[var(--border)]/40 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic();
                        setStep(2);
                      }}
                      className="w-full sm:w-auto py-2.5 text-[9px] uppercase tracking-widest font-bold text-[var(--muted)] hover:text-[var(--text)] text-center transition-colors cursor-pointer"
                    >
                      {t("checkout.buttons.backToShipping", "← Back to Shipping")}
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full sm:w-auto min-h-[48px] py-3.5 px-6 sm:px-8 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-sans text-xs font-black tracking-widest uppercase transition-all duration-300 rounded-xl cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 shadow-xl active:scale-95 border border-transparent hover:border-[var(--gold)] shrink-0"
                    >
                      {isSubmitting ? (
                        <span className="flex items-center gap-2">
                          <span className="w-3.5 h-3.5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                          {t("checkout.submit.processing", "Processing Order...")}
                        </span>
                      ) : paymentMethod === "card" ? (
                        <span className="flex items-center gap-1.5">
                          {t("checkout.submit.payNow", "Proceed to Payment • {amount}").replace("{amount}", `${currency}${pricingSummary.totalAmount.toLocaleString()}`)} <ExternalLink size={12} />
                        </span>
                      ) : (
                        <span>
                          {t("checkout.submit.placeOrder", "Place Order • {amount}").replace("{amount}", `${currency}${pricingSummary.totalAmount.toLocaleString()}`)} ➔
                        </span>
                      )}
                    </button>
                  </div>
    </form>
  );
}
