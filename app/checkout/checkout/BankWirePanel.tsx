// app/checkout/checkout/BankWirePanel.tsx
// Bank wire panel: official account details with 1-click copy, customer
// deposit reference fields, and optional deposit slip upload.
"use client";

import React, { useState } from "react";
import { Camera, Copy, Landmark } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useProducts } from "@/context/ProductsContext";
import { useCheckoutStore } from "@/stores/useCheckoutStore";
import { inputClass } from "./formStyles";

interface BankWirePanelProps {
  triggerHaptic: () => void;
}

export default function BankWirePanel({ triggerHaptic }: BankWirePanelProps) {
  const { t } = useTranslation();
  const { showToast } = useFeedback();
  const { storeSettings } = useProducts();
  const {
    customerBankName, setCustomerBankName,
    bankRefNo, setBankRefNo, bankSlipImage, setBankSlipImage,
  } = useCheckoutStore();
  const [isUploadingSlip, setIsUploadingSlip] = useState(false);

  // Uploads a bank deposit slip image.
  const handleBankSlipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast(t("checkout.toasts.fileTooLarge", "File size exceeds 5MB limit."), "error");
      return;
    }

    setIsUploadingSlip(true);
    showToast(t("checkout.toasts.uploadingSlip", "Uploading bank deposit slip..."), "info");
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        setBankSlipImage(result.url);
        showToast(t("checkout.toasts.slipUploaded", "Bank deposit slip uploaded."), "success");
      } else {
        showToast(t("checkout.toasts.slipFailed", "Failed to upload slip."), "error");
      }
    } catch {
      showToast(t("checkout.toasts.slipUploadError", "Upload error."), "error");
    } finally {
      setIsUploadingSlip(false);
    }
  };

  return (
                    <div className="p-4 bg-[var(--card-bg)] border border-[var(--gold)]/30 rounded-2xl space-y-4 text-left font-sans animate-fadein shadow-sm">
                      {/* Store's official bank details with 1-click copy */}
                      {storeSettings?.bankName ? (
                        <div className="p-3.5 bg-[var(--bg)] border border-[var(--gold)]/40 rounded-xl space-y-2.5 text-xs shadow-inner">
                          <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-2">
                            <span className="font-serif font-bold text-[var(--gold)] flex items-center gap-1.5">
                              <Landmark size={14} className="text-[var(--gold)]" />
                              {storeSettings.bankName}
                            </span>
                            <button
                              type="button"
                              onClick={async () => {
                                triggerHaptic();
                                if (typeof window !== "undefined") {
                                  const bankSummary = `Bank: ${storeSettings.bankName}\nAccount Name: ${storeSettings.bankAccName || "N/A"}\nAccount No: ${storeSettings.bankAccNumber || "N/A"}\nRouting / SWIFT: ${storeSettings.bankRoutingSwift || "N/A"}`;
                                  await navigator.clipboard.writeText(bankSummary);
                                  showToast(t("checkout.bank.copiedToast", "Bank account details copied to clipboard."), "success");
                                }
                              }}
                              className="text-[8.5px] uppercase font-bold text-[var(--gold)] hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Copy size={11} /> {t("checkout.bank.copyDetails", "Copy Details")}
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-sans">
                            <div>
                              <span className="text-[7.5px] uppercase font-bold text-[var(--muted)] block">
                                {t("checkout.bank.accountHolder", "Account Holder Name")}
                              </span>
                              <strong className="text-[var(--text)] font-medium">
                                {storeSettings.bankAccName || "Store Holdings Ltd"}
                              </strong>
                            </div>

                            <div>
                              <span className="text-[7.5px] uppercase font-bold text-[var(--muted)] block">
                                {t("checkout.bank.accountNumber", "Account Number")}
                              </span>
                              <strong className="text-[var(--gold)] font-mono font-bold">
                                {storeSettings.bankAccNumber || "N/A"}
                              </strong>
                            </div>

                            {storeSettings.bankRoutingSwift && (
                              <div className="sm:col-span-2">
                                <span className="text-[7.5px] uppercase font-bold text-[var(--muted)] block">
                                  {t("checkout.bank.routingSwift", "Routing / SWIFT Code")}
                                </span>
                                <span className="text-[10.5px] font-mono text-[var(--text)]">
                                  {storeSettings.bankRoutingSwift}
                                </span>
                              </div>
                            )}
                          </div>

                          {storeSettings.bankInstructions && (
                            <p className="text-[9.5px] text-[var(--muted)] font-light italic leading-relaxed pt-1.5 border-t border-[var(--border)]/30">
                              {storeSettings.bankInstructions}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="p-3 bg-[var(--bg)] border border-[var(--border)] rounded-xl text-[10px] text-[var(--muted)] font-light">
                          {t("checkout.bank.wireFallback", "Please initiate bank wire deposit to our corporate account and attach reference details below.")}
                        </div>
                      )}

                      {/* Customer-side deposit details */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div>
                          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                            {t("checkout.bank.bankNameLabel", "Your Bank Name *")}
                          </label>
                          <input
                            type="text"
                            required
                            value={customerBankName}
                            onChange={(e) => setCustomerBankName(e.target.value)}
                            placeholder={t("checkout.bank.bankNamePlaceholder", "e.g. Sovereign Trust / Standard Bank")}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                            {t("checkout.bank.refLabel", "Transfer / Deposit Reference *")}
                          </label>
                          <input
                            type="text"
                            required
                            value={bankRefNo}
                            onChange={(e) => setBankRefNo(e.target.value.toUpperCase())}
                            placeholder={t("checkout.bank.refPlaceholder", "e.g. REF-9812739")}
                            className={inputClass}
                          />
                        </div>
                      </div>

                      {/* Optional deposit slip attachment */}
                      <div className="pt-2 border-t border-[var(--border)]/40">
                        <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                          {t("checkout.bank.slipLabel", "Attach Deposit Slip (Optional)")}
                        </label>
                        <div className="flex items-center gap-2">
                          <label className="px-3.5 py-1.5 border border-[var(--gold)]/30 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--text)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all bg-[var(--bg)] flex items-center gap-1.5 shadow-sm active:scale-95">
                            <Camera size={12} className="text-[var(--gold)]" />
                            {isUploadingSlip ? t("checkout.mfs.uploading", "Uploading...") : bankSlipImage ? t("checkout.bank.changeSlip", "Change Slip") : t("checkout.bank.uploadSlip", "Upload Slip")}
                            <input
                              type="file"
                              accept="image/*"
                              disabled={isUploadingSlip}
                              onChange={handleBankSlipUpload}
                              className="hidden"
                            />
                          </label>
                          {bankSlipImage && (
                            <span className="text-[9px] text-green-600 font-semibold font-mono">
                              {t("checkout.bank.attached", "✓ Slip Attached")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
  );
}
