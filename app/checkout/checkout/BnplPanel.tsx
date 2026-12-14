// app/checkout/checkout/BnplPanel.tsx
// BNPL panel: auto bank-card EMI or cardless Klarna/Afterpay split, with
// installment math from the cardless split analysis.
"use client";

import React, { useEffect, useMemo } from "react";
import { Sparkles, ShieldCheck, AlertCircle, Calendar, Check } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { useProducts } from "@/context/ProductsContext";
import { localizeText } from "@/lib/i18n-content";
import { useCheckoutStore } from "@/stores/useCheckoutStore";
import type { CardlessSplitMath } from "./types";

const DEFAULT_EMI_BANKS = [
  "Maison Reserve Private Card",
  "Apex Trust Commercial Bank",
  "Continental Sovereign Bank",
  "Imperial Horizon Credit",
  "Metropolitan Global Reserve",
  "Atlantic Premier Credit",
];

interface BnplPanelProps {
  currency: string;
  availableEmiTenures: number[];
  cardlessSplitMath: CardlessSplitMath;
  triggerHaptic: () => void;
  pricingSummary: { totalAmount: number };
  whatsappNumber: string;
}

export default function BnplPanel({ currency, availableEmiTenures, cardlessSplitMath, triggerHaptic, pricingSummary, whatsappNumber }: BnplPanelProps) {
  const { t, language } = useTranslation();
  const { storeSettings } = useProducts();
  const {
    emiType, setEmiType,
    selectedEmiBank, setSelectedEmiBank,
    emiTenure, setEmiTenure,
    cardlessProvider, setCardlessProvider,
    cardlessKlarnaCount, cardlessAfterpayCount,
  } = useCheckoutStore();

  // Bank-card EMI issuers come from the admin settings; the bundled list is
  // only a fallback so a fresh store never renders an empty selector. A
  // per-language override (one bank per line) wins over the base list.
  const emiBankOptions = useMemo(() => {
    const localized = localizeText(storeSettings, language, "bnplEmiBanks", "");
    const localizedBanks = localized
      ? localized.split("\n").map((bank) => bank.trim()).filter(Boolean)
      : [];
    const configured =
      localizedBanks.length > 0 ? localizedBanks : storeSettings?.bnplEmiBanks;
    return Array.isArray(configured) && configured.length > 0 ? configured : DEFAULT_EMI_BANKS;
  }, [storeSettings, language]);

  // Keep the selection inside the configured list — an admin edit or a stale
  // persisted value must never leave the selector pointing at a missing bank.
  useEffect(() => {
    if (!emiBankOptions.includes(selectedEmiBank)) {
      setSelectedEmiBank(emiBankOptions[0]);
    }
  }, [emiBankOptions, selectedEmiBank, setSelectedEmiBank]);

  return (
                    <div className="p-4 sm:p-6 bg-[var(--bg)]/80 border border-[var(--gold)]/40 rounded-3xl space-y-5 text-left font-sans animate-fadein shadow-sm">
                      <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-3">
                        <span className="text-[8.5px] uppercase tracking-[0.2em] text-[var(--gold)] font-bold flex items-center gap-1.5">
                          <Sparkles size={12} className="animate-pulse" /> {t("checkout.bnpl.configTitle", "Flexible Split / EMI Configuration")}
                        </span>
                        <span className="text-[7.5px] font-mono text-green-600 font-bold bg-green-500/10 px-2.5 py-0.5 rounded-full border border-green-500/20 uppercase">
                          {t("checkout.bnpl.smartPlan", "Smart Plan")}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => { triggerHaptic(); setEmiType("auto_card"); }}
                          className={`py-2.5 px-3 rounded-xl border text-[8.5px] sm:text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer text-center ${
                            emiType === "auto_card"
                              ? "bg-[var(--gold)] text-black border-[var(--gold)] font-black shadow-sm"
                              : "bg-[var(--card-bg)] text-[var(--text)]/70 hover:text-[var(--gold)] border-[var(--border)]"
                          }`}
                        >
                          {t("checkout.bnpl.autoCardBtn", "💳 Bank Credit Card EMI")}
                        </button>
                        <button
                          type="button"
                          onClick={() => { triggerHaptic(); setEmiType("manual_cardless"); }}
                          className={`py-2.5 px-3 rounded-xl border text-[8.5px] sm:text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer text-center ${
                            emiType === "manual_cardless"
                              ? "bg-[var(--gold)] text-black border-[var(--gold)] font-black shadow-sm"
                              : "bg-[var(--card-bg)] text-[var(--text)]/70 hover:text-[var(--gold)] border-[var(--border)]"
                          }`}
                        >
                          {t("checkout.bnpl.cardlessBtn", "📱 Cardless Split (Pay-in-Parts)")}
                        </button>
                      </div>

                      {/* Auto card EMI */}
                      {emiType === "auto_card" && (
                        <div className="space-y-3.5 pt-1 animate-fadein">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                                {t("checkout.bnpl.selectBank", "Select Card Issuer Bank")}
                              </label>
                              <select
                                value={selectedEmiBank}
                                onChange={(e) => setSelectedEmiBank(e.target.value)}
                                className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2.5 text-xs font-semibold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                              >
                                {emiBankOptions.map((bank) => (
                                  <option key={bank} value={bank}>{bank}</option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                                {t("checkout.bnpl.selectTenure", "Select EMI Tenure")}
                              </label>
                              <select
                                value={emiTenure}
                                onChange={(e) => setEmiTenure(Number(e.target.value))}
                                className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2.5 text-xs font-mono font-bold text-[var(--gold)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                              >
                                {availableEmiTenures.map((m) => (
                                  <option key={m} value={m}>
                                    {t("checkout.bnpl.monthsPlan", "{m} Months Plan").replace("{m}", String(m))} {m <= 6 ? t("checkout.bnpl.zeroInterest", "(0% Interest)") : ""}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="p-4 bg-[var(--card-bg)] border border-[var(--gold)]/40 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 shadow-inner">
                          <div className="text-left space-y-0.5 font-mono">
                            <span className="text-[7.5px] uppercase tracking-wider text-[var(--muted)] font-sans font-bold block">
                              {t("checkout.bnpl.monthlyInstallment", "Monthly Installment:")}
                            </span>
                            <div className="flex items-baseline gap-1.5">
                              <span className="font-serif text-xl sm:text-2xl font-bold text-[var(--gold)]">
                                {currency}{(pricingSummary.totalAmount / emiTenure).toFixed(2)}
                              </span>
                              <span className="text-[9.5px] text-[var(--muted)] font-sans">{t("checkout.bnpl.perMonth", "/ mo ({m} months)").replace("{m}", String(emiTenure))}</span>
                            </div>
                          </div>

                          <span className="text-[7.5px] sm:text-[8px] uppercase font-bold text-green-600 bg-green-500/10 px-2.5 py-1 rounded-full border border-green-500/20 font-sans">
                            {emiTenure <= 6 ? t("checkout.bnpl.zeroInterestFree", "✓ 0% Interest Free") : t("checkout.bnpl.lowRatePlan", "Low Rate Bank Plan")}
                          </span>
                        </div>

                        {/* Disclosure about how bank-card EMI posts to statements */}
                        <div className="p-3 bg-blue-500/5 border border-blue-500/20 rounded-xl text-[9.5px] text-[var(--muted)] flex items-start gap-2">
                          <ShieldCheck size={14} className="text-blue-500 shrink-0 mt-0.5" />
                          <p className="font-light leading-relaxed">
                            <strong>{t("checkout.bnpl.noticeTitle", "Bank Card EMI Notice:")}</strong> {t("checkout.bnpl.noticeBody", "Your card transaction is authenticated via 256-bit SSL gateway. The merchant settles 100% upfront; depending on your card issuer bank policy, this transaction will be converted into monthly billing statements upon settlement.")}
                          </p>
                        </div>
                      </div>
                      )}

                      {/* Cardless split (Klarna / Afterpay style) */}
                      {emiType === "manual_cardless" && (
                        <div className="space-y-4 pt-1 animate-fadein">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                                {t("checkout.bnpl.providerLabel", "Split Provider")}
                              </label>
                              <select
                                value={cardlessProvider}
                                onChange={(e) => setCardlessProvider(e.target.value as "klarna" | "afterpay")}
                                className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2.5 text-xs font-semibold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                              >
                                <option value="klarna">{t("checkout.bnpl.klarnaOption", "Klarna (Bi-Weekly / Every 2 Weeks)")}</option>
                                <option value="afterpay">{t("checkout.bnpl.afterpayOption", "Afterpay (Monthly / Every Month)")}</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                                {t("checkout.bnpl.frequencyLabel", "Installments Frequency")}
                              </label>
                              <div className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2.5 text-xs font-mono font-bold text-[var(--gold)]">
                                {cardlessSplitMath.isKlarna
                                  ? t("checkout.bnpl.klarnaCount", "{n} Bi-Weekly Payments").replace("{n}", String(cardlessKlarnaCount))
                                  : t("checkout.bnpl.afterpayCount", "{n} Monthly Payments").replace("{n}", String(cardlessAfterpayCount))
                                }
                              </div>
                            </div>
                          </div>

                          {cardlessSplitMath.isMixed && (
                            <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-[10.5px] text-amber-800 dark:text-amber-300 space-y-1">
                              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[8.5px]">
                                <AlertCircle size={13} className="text-amber-500" />
                                <span>{t("checkout.bnpl.mixedTitle", "Smart Down-Payment Allocation Active")}</span>
                              </div>
                              <p className="font-light leading-relaxed">
                                {t("checkout.bnpl.mixedBody", "Eligible products worth {eligible} are split into {count} installments. Ineligible items ({ineligible}) + charges are included in today's down payment.")
                                  .replace("{eligible}", `${currency}${cardlessSplitMath.eligibleAmount.toLocaleString()}`)
                                  .replace("{count}", String(cardlessSplitMath.totalInstallmentsCount))
                                  .replace("{ineligible}", `${currency}${cardlessSplitMath.ineligibleAmount.toLocaleString()}`)}
                              </p>
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="p-4 bg-[var(--card-bg)] border-2 border-[var(--gold)] rounded-2xl space-y-1 shadow-sm text-left font-mono">
                              <span className="text-[8px] uppercase tracking-wider text-[var(--gold)] font-sans font-bold block">
                                {t("checkout.bnpl.downPaymentToday", "1st Payment Today (Down Payment):")}
                              </span>
                              <span className="font-serif text-2xl font-black text-[var(--text)] block">
                                {currency}{cardlessSplitMath.downPaymentToday.toFixed(2)}
                              </span>
                              <span className="text-[8px] text-[var(--muted)] font-sans block">
                                {cardlessSplitMath.isMixed
                                  ? t("checkout.bnpl.initialMixed", "(1st Split: {amount} + Upfront Items)").replace("{amount}", `${currency}${cardlessSplitMath.eligiblePerInstallment.toFixed(2)}`)
                                  : t("checkout.bnpl.initialToday", "(Initial installment charged today)")
                                }
                              </span>
                            </div>

                            <div className="p-4 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl space-y-1 text-left font-mono">
                              <span className="text-[8px] uppercase tracking-wider text-green-600 font-sans font-bold block">
                                {t("checkout.bnpl.nextInstallments", "Next {n} Installments:").replace("{n}", String(cardlessSplitMath.remainingInstallmentsCount))}
                              </span>
                              <span className="font-serif text-2xl font-black text-green-600 block">
                                {currency}{cardlessSplitMath.eligiblePerInstallment.toFixed(2)} <span className="text-xs font-normal text-[var(--muted)] font-sans">{t("checkout.bnpl.perEach", "/ each")}</span>
                              </span>
                              <span className="text-[8px] text-[var(--muted)] font-sans block">
                                {cardlessSplitMath.isKlarna ? t("checkout.bnpl.chargedBiWeekly", "Charged every 2 weeks") : t("checkout.bnpl.chargedMonthly", "Charged every month")}
                              </span>
                            </div>
                          </div>

                          <div className="p-4 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl space-y-2.5">
                            <span className="text-[8px] uppercase tracking-widest font-bold text-[var(--gold)] block flex items-center gap-1">
                              <Calendar size={11} /> {t("checkout.bnpl.scheduleTitle", "Automated Split Schedule Breakdown:")}
                            </span>

                            <div className="space-y-1.5 divide-y divide-[var(--border)]/40 text-xs font-mono">
                              <div className="flex justify-between items-center pt-1">
                                <span className="text-[11px] font-sans font-bold text-[var(--text)] flex items-center gap-1.5">
                                  <span className="w-4 h-4 rounded-full bg-[var(--gold)] text-black text-[8px] font-black flex items-center justify-center">1</span>
                                  {t("checkout.bnpl.dueToday", "Due Today (Down Payment):")}
                                </span>
                                <strong className="text-sm font-bold text-[var(--gold)]">
                                  {currency}{cardlessSplitMath.downPaymentToday.toFixed(2)}
                                </strong>
                              </div>

                              {Array.from({ length: cardlessSplitMath.remainingInstallmentsCount }).map((_, idx) => (
                                <div key={idx} className="flex justify-between items-center pt-1.5">
                                  <span className="text-[10px] font-sans text-[var(--muted)] flex items-center gap-1.5">
                                    <span className="w-4 h-4 rounded-full bg-[var(--bg)] border border-[var(--border)] text-[8px] font-bold flex items-center justify-center text-[var(--text)]">
                                      {idx + 2}
                                    </span>
                                    {t("checkout.bnpl.installmentDue", "Installment #{n} ({date}):", ).replace("{n}", String(idx + 2)).replace("{date}", cardlessSplitMath.getFutureDueDate(idx + 1))}
                                  </span>
                                  <strong className="text-xs font-bold text-green-600">
                                    {currency}{cardlessSplitMath.eligiblePerInstallment.toFixed(2)}
                                  </strong>
                                </div>
                              ))}
                            </div>
                          </div>

                          {whatsappNumber && (
                            <div className="p-3 bg-green-500/5 border border-green-500/20 rounded-2xl text-[10.5px] text-[var(--muted)] space-y-1">
                              <span className="text-[8.5px] uppercase font-bold text-green-600 block flex items-center gap-1">
                                <Check size={11} strokeWidth={3} /> {t("checkout.bnpl.waTitle", "Direct WhatsApp Verification:")}
                              </span>
                              <p className="font-light">
                                {t("checkout.bnpl.waDesc", "Zero interest. Placing this order will immediately open WhatsApp to verify your Cardless plan with our concierge desk.")}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
  );
}
