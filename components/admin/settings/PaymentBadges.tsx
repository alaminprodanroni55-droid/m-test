// components/admin/settings/PaymentBadges.tsx
// Settings accordion block 12: Payment Partner Logos & Footer Badges.
// Owns the payment badge list state (persisted as JSON in store settings).

"use client";

import React, { useState } from "react";
import { Upload } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import type { StoreSettings } from "@/types/ecommerce";
import { uploadFile } from "@/components/admin/product-form/uploadFile";
import SettingsSection from "./SettingsSection";
import { safeParseJSONList, DEFAULT_PAYMENT_LIST, type PaymentBadgeItem } from "./settingsTypes";

interface PaymentBadgesSectionProps {
  open: boolean;
  onToggle: () => void;
  paymentBadgesConfig: string;
  setPaymentBadgesConfig: (val: string) => void;
  storeSettings: StoreSettings | null;
}

export default function PaymentBadgesSection({ open, onToggle, paymentBadgesConfig, setPaymentBadgesConfig, storeSettings }: PaymentBadgesSectionProps) {
  const { showToast } = useFeedback();
  const [isUploadingPaymentIdx, setIsUploadingPaymentIdx] = useState<number | null>(null);

  const getParsedPaymentList = (): PaymentBadgeItem[] =>
    safeParseJSONList<PaymentBadgeItem>(paymentBadgesConfig || storeSettings?.paymentBadgesConfig, DEFAULT_PAYMENT_LIST);

  const handleAddPaymentBadge = () => {
    const currentList = getParsedPaymentList();
    const newItem: PaymentBadgeItem = { id: `pay-${Date.now()}`, name: "Apple Pay", badgeText: "\uf8ffPay", logoUrl: "" };
    const updatedJson = JSON.stringify([...currentList, newItem]);
    setPaymentBadgesConfig(updatedJson);
  };

  const handleUpdatePaymentField = (idx: number, field: keyof PaymentBadgeItem, value: string) => {
    const currentList = getParsedPaymentList();
    if (currentList[idx]) {
      currentList[idx][field] = value;
      const updatedJson = JSON.stringify(currentList);
      setPaymentBadgesConfig(updatedJson);
    }
  };

  const handleDeletePaymentBadge = (idx: number) => {
    const currentList = getParsedPaymentList();
    const updatedList = currentList.filter((_, i) => i !== idx);
    const updatedJson = JSON.stringify(updatedList);
    setPaymentBadgesConfig(updatedJson);
  };

  const handlePaymentLogoUpload = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast("File size exceeds 5MB.", "error");
      return;
    }

    setIsUploadingPaymentIdx(idx);
    showToast("Uploading payment logo...", "info");

    try {
      const url = await uploadFile(file, "payments");
      if (url) {
        handleUpdatePaymentField(idx, "logoUrl", url);
        showToast("Payment logo uploaded!", "success");
      } else {
        showToast("Upload failed.", "error");
      }
    } finally {
      setIsUploadingPaymentIdx(null);
      e.target.value = "";
    }
  };

  return (
    <SettingsSection
      n={12}
      tag="Trust Badges"
      title="Payment Partner Logos & Footer Badges"
      open={open}
      onToggle={onToggle}
    >
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddPaymentBadge}
                  className="px-3.5 py-1.5 border border-[var(--gold)]/40 text-[var(--gold)] hover:bg-[var(--gold)]/10 text-[8px] font-bold uppercase tracking-wider rounded-xl cursor-pointer active:scale-95"
                >
                  + Add Payment Logo
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {getParsedPaymentList().map((item: PaymentBadgeItem, idx: number) => (
                  <div key={item.id || idx} className="p-4 bg-[var(--bg)]/40 border border-[var(--border)] rounded-2xl space-y-2.5 relative">
                    <div className="flex justify-between items-center">
                      <input
                        type="text"
                        value={item.name || ""}
                        onChange={(e) => handleUpdatePaymentField(idx, "name", e.target.value)}
                        placeholder="Gateway Name"
                        className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-1.5 text-xs font-bold text-[var(--text)]"
                      />
                      <button
                        type="button"
                        onClick={() => handleDeletePaymentBadge(idx)}
                        className="text-red-500 hover:text-red-700 font-bold text-xs cursor-pointer p-1"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <input
                        type="text"
                        value={item.badgeText || ""}
                        onChange={(e) => handleUpdatePaymentField(idx, "badgeText", e.target.value)}
                        placeholder="Short Code"
                        className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-2.5 py-1.5 text-[10px] font-mono text-[var(--gold)]"
                      />

                      <div className="flex gap-1.5 items-center">
                        <input
                          type="url"
                          value={item.logoUrl || ""}
                          onChange={(e) => handleUpdatePaymentField(idx, "logoUrl", e.target.value)}
                          placeholder="Logo URL / SVG"
                          className="flex-1 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-2.5 py-1.5 text-[10px] font-mono text-[var(--muted)] min-w-0"
                        />
                        <label className="px-2.5 py-1.5 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[7.5px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--card-bg)] flex items-center gap-1">
                          <Upload size={8} />
                          {isUploadingPaymentIdx === idx ? "..." : "Upload"}
                          <input
                            type="file"
                            accept="image/*,.svg"
                            disabled={isUploadingPaymentIdx === idx}
                            onChange={(e) => handlePaymentLogoUpload(idx, e)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {item.logoUrl && (
                      <div className="mt-1 relative h-7 w-20 border border-[var(--border)] rounded bg-stone-900 p-1 flex items-center justify-center">
                        <img loading="lazy" decoding="async" src={item.logoUrl} alt="Preview" className="h-full w-full object-contain" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
    </SettingsSection>
  );
}
