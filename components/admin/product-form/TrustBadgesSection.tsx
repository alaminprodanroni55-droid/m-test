// components/admin/product-form/TrustBadgesSection.tsx
"use client";

import React, { useState } from "react";
import { Upload } from "lucide-react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import { useFeedback } from "@/context/FeedbackContext";
import type { TrustBadgeItem } from "@/types/ecommerce";
import { uploadFile } from "./uploadFile";
import TranslationButton from "./TranslationButton";

// Section 9c: product-specific custom trust badges with logo/SVG upload.
export default function TrustBadgesSection() {
  const form = useProductFormStore();
  const { showToast } = useFeedback();

  const [isUploadingBadgeIdx, setIsUploadingBadgeIdx] = useState<number | null>(null);

  // Handles uploading a custom logo/SVG for a trust badge.
  const handleTrustBadgeLogoUpload = async (badgeIdx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingBadgeIdx(badgeIdx);

    const uploadedUrl = await uploadFile(file, "badges");
    if (uploadedUrl) {
      form.setCustomTrustBadgesInput((prev) => {
        const updated = [...prev];
        updated[badgeIdx] = { ...updated[badgeIdx], customLogoUrl: uploadedUrl };
        return updated;
      });
      showToast("Badge logo uploaded!", "success");
    } else {
      showToast("Failed to upload badge logo.", "error");
    }

    setIsUploadingBadgeIdx(null);
    e.target.value = "";
  };

  return (
            <div className="space-y-3 border-t border-[var(--border)]/60 pt-4 mt-2 text-left select-none font-sans">
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-[var(--gold)] font-bold block">
                    Product-Specific Trust Badges ({form.customTrustBadgesInput.length})
                  </span>
                  <p className="text-[8px] text-[var(--muted)]">
                    Upload custom logos/SVGs or select icons (leave empty to show the global 3 badges).
                  </p>
                </div>
                <div className="flex gap-1.5 items-center shrink-0">
                  <TranslationButton field="badges" />
                  <button
                  type="button"
                  onClick={() =>
                    form.setCustomTrustBadgesInput((prev) => [
                      ...prev,
                      { id: `tb-${Date.now()}`, iconName: "ShieldCheck", label: "Guaranteed Checkout", description: "256-bit SSL encrypted", customLogoUrl: "" },
                    ])
                  }
                  className="text-[8px] uppercase tracking-wider text-[var(--gold)] border border-[var(--gold)]/40 px-2.5 py-1 rounded-lg hover:bg-[var(--gold)]/10 font-bold cursor-pointer shrink-0"
                >
                  + Add Custom Badge
                  </button>
                </div>
              </div>

              {form.customTrustBadgesInput.length > 0 && (
                <div className="space-y-2.5 max-h-56 overflow-y-auto no-scrollbar animate-fadein">
                  {form.customTrustBadgesInput.map((badge: TrustBadgeItem, bIdx: number) => (
                    <div key={bIdx} className="p-3 bg-[var(--bg)]/50 border border-[var(--border)] rounded-xl space-y-2 relative">
                      <button
                        type="button"
                        onClick={() => form.setCustomTrustBadgesInput((prev) => prev.filter((_, i) => i !== bIdx))}
                        className="absolute top-2 right-2 text-red-500 font-bold text-xs cursor-pointer"
                      >
                        ✕
                      </button>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[7px] uppercase font-bold text-[var(--muted)]">Icon</label>
                          <select
                            value={badge.iconName || "ShieldCheck"}
                            onChange={(e) => {
                              form.setCustomTrustBadgesInput((prev) => {
                                const updated = [...prev];
                                updated[bIdx].iconName = e.target.value;
                                return updated;
                              });
                            }}
                            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-1.5 py-1 text-[9px] font-bold text-[var(--gold)] cursor-pointer"
                          >
                            <option value="Lock">Lock Icon</option>
                            <option value="Truck">Truck Icon</option>
                            <option value="RotateCcw">Return Icon</option>
                            <option value="ShieldCheck">Shield Icon</option>
                            <option value="Sparkles">Sparkles Icon</option>
                            <option value="Award">Award Icon</option>
                          </select>
                        </div>

                        <div className="col-span-2">
                          <label className="block text-[7px] uppercase font-bold text-[var(--muted)]">Badge Headline</label>
                          <input
                            type="text"
                            value={badge.label}
                            onChange={(e) => {
                              form.setCustomTrustBadgesInput((prev) => {
                                const updated = [...prev];
                                updated[bIdx].label = e.target.value;
                                return updated;
                              });
                            }}
                            placeholder="e.g., Guaranteed Checkout"
                            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[9px] text-[var(--text)] font-semibold"
                          />
                        </div>
                      </div>

                      {/* Custom Logo/SVG Upload */}
                      <div>
                        <label className="block text-[7px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                          Custom Logo Image / SVG (Upload or URL)
                        </label>
                        <div className="flex gap-1.5 items-center">
                          <input
                            type="url"
                            value={badge.customLogoUrl || ""}
                            onChange={(e) => {
                              form.setCustomTrustBadgesInput((prev) => {
                                const updated = [...prev];
                                updated[bIdx].customLogoUrl = e.target.value;
                                return updated;
                              });
                            }}
                            placeholder="https://.../logo.png"
                            className="flex-1 bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[9px] text-[var(--text)] font-mono focus:outline-none"
                          />
                          <label className="px-2.5 py-1 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded cursor-pointer transition-all shrink-0 bg-[var(--card-bg)] flex items-center gap-1">
                            <Upload size={9} />
                            {isUploadingBadgeIdx === bIdx ? "..." : "Upload Logo"}
                            <input
                              type="file"
                              accept="image/*,.svg"
                              disabled={isUploadingBadgeIdx === bIdx}
                              onChange={(e) => handleTrustBadgeLogoUpload(bIdx, e)}
                              className="hidden"
                            />
                          </label>
                        </div>
                        {badge.customLogoUrl && (
                          <div className="mt-1.5 relative h-7 w-14 border border-[var(--border)] rounded bg-stone-900 p-0.5">
                            <img loading="lazy" decoding="async" src={badge.customLogoUrl} alt="Logo Preview" className="h-full w-full object-contain" />
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-[7px] uppercase font-bold text-[var(--muted)]">Short Subtitle</label>
                        <input
                          type="text"
                          value={badge.description || ""}
                          onChange={(e) => {
                            form.setCustomTrustBadgesInput((prev) => {
                              const updated = [...prev];
                              updated[bIdx].description = e.target.value;
                              return updated;
                            });
                          }}
                          placeholder="e.g., 256-bit SSL encrypted"
                          className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2.5 py-1 text-[9px] text-[var(--muted)]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
  );
}
