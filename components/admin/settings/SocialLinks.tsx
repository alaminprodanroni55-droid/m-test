// components/admin/settings/SocialLinks.tsx
// Settings accordion block 11: Social Media Links & Custom SVG Icons.
// Owns the social links list state (persisted as JSON in store settings).

"use client";

import React, { useState } from "react";
import { Upload } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import type { StoreSettings } from "@/types/ecommerce";
import { uploadFile } from "@/components/admin/product-form/uploadFile";
import SettingsSection from "./SettingsSection";
import { safeParseJSONList, DEFAULT_SOCIAL_LIST, type SocialLinkItem } from "./settingsTypes";

interface SocialLinksSectionProps {
  open: boolean;
  onToggle: () => void;
  socialLinksConfig: string;
  setSocialLinksConfig: (val: string) => void;
  storeSettings: StoreSettings | null;
}

export default function SocialLinksSection({ open, onToggle, socialLinksConfig, setSocialLinksConfig, storeSettings }: SocialLinksSectionProps) {
  const { showToast } = useFeedback();
  const [isUploadingSocialIdx, setIsUploadingSocialIdx] = useState<number | null>(null);

  const getParsedSocialList = (): SocialLinkItem[] =>
    safeParseJSONList<SocialLinkItem>(socialLinksConfig || storeSettings?.socialLinksConfig, DEFAULT_SOCIAL_LIST);

  const handleAddSocialLink = () => {
    const currentList = getParsedSocialList();
    const newItem: SocialLinkItem = { id: `soc-${Date.now()}`, name: "WhatsApp", url: "https://", iconUrl: "" };
    const updatedJson = JSON.stringify([...currentList, newItem]);
    setSocialLinksConfig(updatedJson);
  };

  const handleUpdateSocialField = (idx: number, field: keyof SocialLinkItem, value: string) => {
    const currentList = getParsedSocialList();
    if (currentList[idx]) {
      currentList[idx][field] = value;
      const updatedJson = JSON.stringify(currentList);
      setSocialLinksConfig(updatedJson);
    }
  };

  const handleDeleteSocialLink = (idx: number) => {
    const currentList = getParsedSocialList();
    const updatedList = currentList.filter((_, i) => i !== idx);
    const updatedJson = JSON.stringify(updatedList);
    setSocialLinksConfig(updatedJson);
  };

  const handleSocialIconUpload = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast("File size exceeds 5MB.", "error");
      return;
    }

    setIsUploadingSocialIdx(idx);
    showToast("Uploading social icon...", "info");

    try {
      const url = await uploadFile(file, "social");
      if (url) {
        handleUpdateSocialField(idx, "iconUrl", url);
        showToast("Social icon uploaded!", "success");
      } else {
        showToast("Upload failed.", "error");
      }
    } finally {
      setIsUploadingSocialIdx(null);
      e.target.value = "";
    }
  };

  return (
    <SettingsSection
      n={11}
      tag="Channels"
      title="Social Media Links & Custom SVG Icons"
      open={open}
      onToggle={onToggle}
    >
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddSocialLink}
                  className="px-3.5 py-1.5 border border-[var(--gold)]/40 text-[var(--gold)] hover:bg-[var(--gold)]/10 text-[8px] font-bold uppercase tracking-wider rounded-xl cursor-pointer active:scale-95"
                >
                  + Add Social Link
                </button>
              </div>

              <div className="space-y-3">
                {getParsedSocialList().map((item: SocialLinkItem, idx: number) => (
                  <div key={item.id || idx} className="p-3.5 bg-[var(--bg)]/40 border border-[var(--border)] rounded-2xl flex flex-col sm:flex-row items-center gap-3 relative">
                    <input
                      type="text"
                      value={item.name || ""}
                      onChange={(e) => handleUpdateSocialField(idx, "name", e.target.value)}
                      placeholder="Platform Name"
                      className="w-full sm:w-1/4 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-semibold"
                    />

                    <input
                      type="url"
                      value={item.url || ""}
                      onChange={(e) => handleUpdateSocialField(idx, "url", e.target.value)}
                      placeholder="https://..."
                      className="w-full sm:w-1/3 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono text-[var(--gold)]"
                    />

                    <div className="w-full sm:w-5/12 flex gap-1.5 items-center">
                      <input
                        type="url"
                        value={item.iconUrl || ""}
                        onChange={(e) => handleUpdateSocialField(idx, "iconUrl", e.target.value)}
                        placeholder="Custom SVG/Icon URL"
                        className="flex-1 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--muted)] font-mono"
                      />
                      <label className="px-3 py-2 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--card-bg)] flex items-center gap-1">
                        <Upload size={9} />
                        {isUploadingSocialIdx === idx ? "..." : "Upload"}
                        <input
                          type="file"
                          accept="image/*,.svg"
                          disabled={isUploadingSocialIdx === idx}
                          onChange={(e) => handleSocialIconUpload(idx, e)}
                          className="hidden"
                        />
                      </label>

                      {item.iconUrl && (
                        <div className="w-8 h-8 rounded-lg border border-[var(--border)] bg-stone-900 p-1 shrink-0 flex items-center justify-center">
                          <img loading="lazy" decoding="async" src={item.iconUrl} alt="Preview" className="w-full h-full object-contain" />
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteSocialLink(idx)}
                      className="text-red-500 hover:text-red-700 font-bold text-xs p-1 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
    </SettingsSection>
  );
}
