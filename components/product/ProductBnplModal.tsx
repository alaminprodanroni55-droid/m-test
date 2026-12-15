// components/product/ProductBnplModal.tsx
// This client component renders a modal that displays flexible payment options
// for a product, including Klarna (bi-weekly installments), Afterpay (monthly
// installments), and Bank EMI (credit card installment plans). The available
// options and their configurations (installment counts, EMI tenures) are driven
// by the product's BNPL configuration set in the admin panel. The modal allows
// users to compare payment plans and select their preferred option.

"use client";

import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { X, Sparkles, ShieldCheck } from "lucide-react";
import type { Product, BnplConfig } from "@/types/ecommerce";
import { sanitizeBnplConfig } from "@/lib/bnplConfig";
import { useTranslation } from "@/context/LanguageContext";

interface ProductBnplModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  finalPrice: number;
  currency: string;
  activeTab: "klarna" | "afterpay" | "emi";
  setActiveTab: (tab: "klarna" | "afterpay" | "emi") => void;
  storeName: string;
}

export function ProductBnplModal({
  isOpen,
  onClose,
  product,
  finalPrice,
  currency,
  activeTab,
  setActiveTab,
  storeName,
}: ProductBnplModalProps) {
  const [isClient, setIsClient] = useState(false);
  const [selectedBank, setSelectedBank] = useState("Maison Reserve Private Card");
  const { t, language } = useTranslation();

  // Parse the BNPL configuration from the product, falling back to defaults.
  // Malformed counts (zero/negative/NaN) are clamped so schedule math and
  // installment divisions never receive an invalid value.
  const bnplConfig: BnplConfig = useMemo(
    () => sanitizeBnplConfig(product.bnplConfig),
    [product.bnplConfig]
  );

  // Extract the allowed EMI tenures from the configuration.
  const allowedEmiTenures = useMemo<number[]>(() => {
    if (bnplConfig.emiTenures && Array.isArray(bnplConfig.emiTenures) && bnplConfig.emiTenures.length > 0) {
      return bnplConfig.emiTenures.sort((a, b) => a - b);
    }
    return [3, 6, 12, 24];
  }, [bnplConfig.emiTenures]);

  const [selectedEmiTenure, setSelectedEmiTenure] = useState<number>(allowedEmiTenures[0] || 6);

  // Sync the selected tenure with the first allowed tenure when the list changes.
  useEffect(() => {
    if (allowedEmiTenures.length > 0 && !allowedEmiTenures.includes(selectedEmiTenure)) {
      setSelectedEmiTenure(allowedEmiTenures[0]);
    }
  }, [allowedEmiTenures, selectedEmiTenure]);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Auto-select a valid tab when the modal opens, respecting the enabled options.
  useEffect(() => {
    if (isOpen) {
      if (bnplConfig.enableKlarna && activeTab === "klarna") return;
      if (bnplConfig.enableAfterpay && activeTab === "afterpay") return;
      if (bnplConfig.enableEmi && activeTab === "emi") return;

      if (bnplConfig.enableKlarna) setActiveTab("klarna");
      else if (bnplConfig.enableAfterpay) setActiveTab("afterpay");
      else if (bnplConfig.enableEmi) setActiveTab("emi");
    }
  }, [isOpen, bnplConfig, activeTab, setActiveTab]);

  if (!isOpen || !isClient) return null;

  // Calculate installment amounts for each payment method.
  const klarnaCount = bnplConfig.klarnaInstallments || 4;
  const klarnaInstallment = (finalPrice / klarnaCount).toFixed(2);

  const afterpayCount = bnplConfig.afterpayInstallments || 3;
  const afterpayInstallment = (finalPrice / afterpayCount).toFixed(2);

  const emiInstallment = (finalPrice / selectedEmiTenure).toFixed(2);

  // Helper to format a future date based on the number of days to add.
  const getFutureDate = (daysToAdd: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysToAdd);
    const dayLocale = language === "bn" ? "bn-BD" : language === "ar" ? "ar-EG" : "en-US";
    return d.toLocaleDateString(dayLocale, { month: "short", day: "numeric" });
  };

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/85 backdrop-blur-md z-[99999] flex items-center justify-center p-4 sm:p-6 animate-fadein font-sans select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--card-bg)] border border-[var(--gold)]/40 rounded-3xl p-6 md:p-8 w-full max-w-lg shadow-2xl relative text-left space-y-5 max-h-[90vh] overflow-y-auto no-scrollbar"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-white/70 hover:text-white bg-black/60 border border-white/20 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors z-30"
          aria-label={t("pdpMod.bnpl.closeAria", "Close BNPL Modal")}
        >
          <X size={16} />
        </button>

        <div>
          <div className="flex items-center gap-1.5 text-[var(--gold)] font-bold text-[8.5px] uppercase tracking-[0.3em] mb-1">
            <Sparkles size={12} className="animate-pulse" />
            <span>{t("pdpMod.bnpl.header", "{storeName} Flexible Finance").replace("{storeName}", storeName)}</span>
          </div>
          <h3 className="font-serif text-lg font-bold text-[var(--text)]">
            {t("pdpMod.bnpl.title", "Custom Installment & EMI Plans")}
          </h3>
          <p className="text-[10px] text-[var(--muted)] font-light leading-relaxed mt-0.5">
            {t("pdpMod.bnpl.totalLabel", "Total Item Price:")} <strong className="text-[var(--text)] font-serif">{currency}{finalPrice.toLocaleString()}</strong>
          </p>
        </div>

        {/* Tabs: only show options that are enabled in the product configuration */}
        <div className="flex gap-1.5 p-1 bg-[var(--bg)] border border-[var(--border)] rounded-2xl">
          {bnplConfig.enableKlarna !== false && (
            <button
              type="button"
              onClick={() => setActiveTab("klarna")}
              className={`flex-1 py-2 px-1 text-center rounded-xl text-[9px] font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === "klarna"
                  ? "bg-[var(--gold)] text-black shadow-md"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {t("pdpMod.bnpl.tabKlarna", "Klarna ({count}x)").replace("{count}", String(klarnaCount))}
            </button>
          )}

          {bnplConfig.enableAfterpay !== false && (
            <button
              type="button"
              onClick={() => setActiveTab("afterpay")}
              className={`flex-1 py-2 px-1 text-center rounded-xl text-[9px] font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === "afterpay"
                  ? "bg-[var(--gold)] text-black shadow-md"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {t("pdpMod.bnpl.tabAfterpay", "Afterpay ({count}x)").replace("{count}", String(afterpayCount))}
            </button>
          )}

          {bnplConfig.enableEmi !== false && (
            <button
              type="button"
              onClick={() => setActiveTab("emi")}
              className={`flex-1 py-2 px-1 text-center rounded-xl text-[9px] font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === "emi"
                  ? "bg-[var(--gold)] text-black shadow-md"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {t("pdpMod.bnpl.tabEmi", "Bank EMI ({tenures}m)").replace("{tenures}", allowedEmiTenures.join(","))}
            </button>
          )}
        </div>

        {/* Klarna Tab: displays a bi-weekly payment schedule */}
        {activeTab === "klarna" && bnplConfig.enableKlarna !== false && (
          <div className="space-y-4 animate-fadein">
            <div className="p-4 bg-[var(--bg)]/60 border border-[var(--border)] rounded-2xl space-y-2">
              <div className="flex justify-between items-baseline">
                <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--gold)]">
                  {t("pdpMod.bnpl.klarnaTitle", "Klarna Pay in {count} Bi-Weekly Payments").replace("{count}", String(klarnaCount))}
                </span>
                <span className="text-[8px] uppercase font-bold text-green-600 bg-green-500/10 px-2 py-0.5 rounded-full border border-green-500/20">
                  {t("pdpMod.bnpl.zeroInterest", "0% Interest")}
                </span>
              </div>
              <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed">
                {t(
                  "pdpMod.bnpl.klarnaDesc",
                  "Split your purchase into {count} equal payments every 2 weeks. Automatically deducted from your card."
                ).replace("{count}", String(klarnaCount))}
              </p>
            </div>

            {/* Dynamic Klarna payment schedule */}
            <div className="space-y-2 text-xs font-mono">
              <span className="text-[8px] uppercase font-bold text-[var(--muted)] block font-sans tracking-wider">
                {t("pdpMod.bnpl.scheduleTitle", "Automated Payment Schedule:")}
              </span>
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                {Array.from({ length: klarnaCount }).map((_, idx) => (
                  <div key={idx} className="p-2.5 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl flex justify-between items-center">
                    <span className="text-[var(--muted)]">
                      {idx === 0
                        ? t("pdpMod.bnpl.klarnaFirst", "1st (Today):")
                        : language === "en"
                        ? `${idx + 1}${idx === 1 ? "nd" : idx === 2 ? "rd" : "th"} (${getFutureDate(idx * 14)}):`
                        : t("pdpMod.bnpl.klarnaNth", "{n} ({date}):")
                            .replace("{n}", String(idx + 1))
                            .replace("{date}", getFutureDate(idx * 14))}
                    </span>
                    <strong className={idx === 0 ? "text-[var(--gold)]" : "text-[var(--text)]"}>
                      {currency}{klarnaInstallment}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Afterpay Tab: displays a monthly payment schedule */}
        {activeTab === "afterpay" && bnplConfig.enableAfterpay !== false && (
          <div className="space-y-4 animate-fadein">
            <div className="p-4 bg-[var(--bg)]/60 border border-[var(--border)] rounded-2xl space-y-2">
              <div className="flex justify-between items-baseline">
                <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--gold)]">
                  {t("pdpMod.bnpl.afterpayTitle", "Afterpay {count} Monthly Installments").replace("{count}", String(afterpayCount))}
                </span>
                <span className="text-[8px] uppercase font-bold text-green-600 bg-green-500/10 px-2 py-0.5 rounded-full border border-green-500/20">
                  {t("pdpMod.bnpl.zeroInterest", "0% Interest")}
                </span>
              </div>
              <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed">
                {t(
                  "pdpMod.bnpl.afterpayDesc",
                  "Pay 1st portion today and remaining {count} installments every 30 days."
                ).replace("{count}", String(afterpayCount - 1))}
              </p>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <span className="text-[8px] uppercase font-bold text-[var(--muted)] block font-sans tracking-wider">
                {t("pdpMod.bnpl.monthlyScheduleTitle", "Monthly Schedule ({count} Months):").replace("{count}", String(afterpayCount))}
              </span>
              <div className={`grid ${afterpayCount === 2 ? "grid-cols-2" : "grid-cols-3"} gap-2 text-[10px]`}>
                {Array.from({ length: afterpayCount }).map((_, idx) => (
                  <div key={idx} className="p-2.5 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl flex flex-col items-center">
                    <span className="text-[8px] text-[var(--muted)]">
                      {idx === 0
                        ? t("pdpMod.bnpl.today", "Today")
                        : t("pdpMod.bnpl.monthN", "Month {n}").replace("{n}", String(idx + 1))}
                    </span>
                    <strong className={idx === 0 ? "text-[var(--gold)]" : "text-[var(--text)]"} style={{ marginTop: "2px" }}>
                      {currency}{afterpayInstallment}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Bank EMI Tab: displays selected tenure and monthly installment */}
        {activeTab === "emi" && bnplConfig.enableEmi !== false && (
          <div className="space-y-4 animate-fadein">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1">
                  {t("pdpMod.bnpl.bankLabel", "Card Issuer Bank")}
                </label>
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-semibold text-[var(--text)] focus:outline-none"
                >
                  <option value="Maison Reserve Private Card">{t("product.bnpl.reserve", "Maison Reserve (Amex / Visa / MC)")}</option>
                  <option value="Apex Trust Commercial Bank">{t("product.bnpl.partner1", "Apex Trust Commercial Card")}</option>
                  <option value="Continental Sovereign Bank">{t("product.bnpl.partner2", "Continental Sovereign Bank")}</option>
                  <option value="Imperial Horizon Credit">{t("product.bnpl.partner3", "Imperial Horizon Credit")}</option>
                  <option value="Metropolitan Global Reserve">{t("product.bnpl.partner4", "Metropolitan Global Reserve")}</option>
                </select>
              </div>

              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1">
                  {t("pdpMod.bnpl.tenureLabel", "Offered Tenure")}
                </label>
                <select
                  value={selectedEmiTenure}
                  onChange={(e) => setSelectedEmiTenure(Number(e.target.value))}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono font-bold text-[var(--gold)] focus:outline-none cursor-pointer"
                >
                  {allowedEmiTenures.map((m) => (
                    <option key={m} value={m}>
                      {t("pdpMod.bnpl.tenureOption", "{m} Months EMI").replace("{m}", String(m))}{" "}
                      {m <= 6 ? t("pdpMod.bnpl.tenureZero", "(0% Interest)") : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-4 bg-[var(--bg)] border border-[var(--gold)]/30 rounded-2xl flex justify-between items-center font-mono">
              <div className="text-left space-y-0.5">
                <span className="text-[8px] uppercase font-bold text-[var(--muted)] font-sans block">
                  {t("pdpMod.bnpl.monthlyInstallment", "Monthly Installment")}
                </span>
                <span className="text-xl font-bold text-[var(--gold)]">
                  {currency}{emiInstallment} <span className="text-[9px] font-sans font-normal text-[var(--muted)]">{t("pdpMod.bnpl.perMonth", "/ month")}</span>
                </span>
              </div>
              <span className="text-[8px] uppercase font-bold text-green-600 bg-green-500/10 px-2.5 py-1 rounded-full border border-green-500/20 font-sans">
                {selectedEmiTenure <= 6
                  ? t("pdpMod.bnpl.feeZero", "0% Processing Fee")
                  : t("pdpMod.bnpl.lowRate", "Low Rate Plan")}
              </span>
            </div>
          </div>
        )}

        {/* Footer with security badge and apply button */}
        <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]/40 text-[9px] text-[var(--muted)] font-sans">
          <span className="flex items-center gap-1">
            <ShieldCheck size={13} className="text-green-500" /> {t("pdpMod.bnpl.instantApproval", "Instant Online Approval")}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-[var(--gold)] text-black hover:bg-white font-bold uppercase tracking-widest text-[9px] rounded-xl transition-all cursor-pointer shadow-md active:scale-95 shrink-0"
          >
            {t("pdpMod.bnpl.applyPlan", "Apply Plan ➔")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
