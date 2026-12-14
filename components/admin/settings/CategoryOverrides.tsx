// components/admin/settings/CategoryOverrides.tsx
// Settings accordion block 13: Category Showcase Cover Images & Titles.
// Owns the category override manager state (persisted as JSON in store settings).

"use client";

import React, { useState } from "react";
import { Search, Upload } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import type { Product, StoreSettings } from "@/types/ecommerce";
import { uploadFile } from "@/components/admin/product-form/uploadFile";
import SettingsSection from "./SettingsSection";
import type { CategoryOverrideItem } from "./settingsTypes";

interface CategoryOverridesSectionProps {
  open: boolean;
  onToggle: () => void;
  categoryCustomConfig: string;
  setCategoryCustomConfig: (val: string) => void;
  storeSettings: StoreSettings | null;
  products: Product[];
  translationsSlot?: React.ReactNode;
}

function collectCategoryOverrides(
  activeStr: string | undefined
): Record<string, CategoryOverrideItem> {
  const categoryOverrides: Record<string, CategoryOverrideItem> = {};

  if (activeStr) {
    try {
      const parsed = typeof activeStr === "string" ? JSON.parse(activeStr) : activeStr;
      if (Array.isArray(parsed)) {
        parsed.forEach((item: CategoryOverrideItem) => {
          if (item.categoryName) {
            categoryOverrides[item.categoryName.trim().toLowerCase()] = item;
          }
        });
      }
    } catch {}
  }

  return categoryOverrides;
}

export default function CategoryOverridesSection({ open, onToggle, categoryCustomConfig, setCategoryCustomConfig, storeSettings, products, translationsSlot }: CategoryOverridesSectionProps) {
  const { showToast } = useFeedback();
  const [catManagerSearch, setCatManagerSearch] = useState("");
  const [catFilterMode, setCatFilterMode] = useState<"all" | "active">("all");
  const [isUploadingCatCover, setIsUploadingCatCover] = useState<string | null>(null);

  const updateCategoryOverrideField = (catName: string, fieldName: keyof CategoryOverrideItem, fieldValue: string) => {
    let currentList: CategoryOverrideItem[] = [];
    const activeConfigStr = categoryCustomConfig || storeSettings?.categoryCustomConfig;

    if (activeConfigStr) {
      try {
        currentList = typeof activeConfigStr === "string" ? JSON.parse(activeConfigStr) : activeConfigStr;
        if (!Array.isArray(currentList)) currentList = [];
      } catch {
        currentList = [];
      }
    }

    const key = catName.trim().toLowerCase();
    const existingIdx = currentList.findIndex(
      (item: CategoryOverrideItem) => item.categoryName?.trim().toLowerCase() === key
    );

    if (existingIdx >= 0) {
      currentList[existingIdx] = {
        ...currentList[existingIdx],
        categoryName: catName,
        [fieldName]: fieldValue,
      };
    } else {
      currentList.push({
        categoryName: catName,
        [fieldName]: fieldValue,
      });
    }

    const updatedJsonStr = JSON.stringify(currentList);
    setCategoryCustomConfig(updatedJsonStr);
  };

  const handleCategoryCoverUpload = async (catName: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast("File size exceeds 5MB.", "error");
      return;
    }

    setIsUploadingCatCover(catName);
    showToast(`Uploading cover image for ${catName}...`, "info");

    try {
      const url = await uploadFile(file, "categories");
      if (url) {
        updateCategoryOverrideField(catName, "customImage", url);
        showToast(`Category cover uploaded for ${catName}!`, "success");
      } else {
        showToast("Upload failed.", "error");
      }
    } finally {
      setIsUploadingCatCover(null);
      e.target.value = "";
    }
  };

  return (
    <SettingsSection
      n={13}
      tag="Catalog Covers"
      title="Category Showcase Cover Images & Titles"
      open={open}
      onToggle={onToggle}
    >
              {translationsSlot}
              <div className="p-3 bg-[var(--bg)]/50 border border-[var(--border)]/60 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <div className="relative w-full sm:w-72">
                  <input
                    type="text"
                    value={catManagerSearch}
                    onChange={(e) => setCatManagerSearch(e.target.value)}
                    placeholder="Search categories..."
                    className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 pl-8 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-medium"
                  />
                  <Search size={13} className="absolute left-2.5 top-2.5 text-[var(--muted)]" />
                </div>

                {(() => {
                  const detectedCats: string[] = Array.from(
                    new Set(
                      (products || []).map((p: Product) => {
                        const rawCat = (p.category || "General").trim();
                        return rawCat.split(/[\/➔]/)[0].trim();
                      })
                    )
                  ).filter((item): item is string => Boolean(item));

                  const activeConfigStr = categoryCustomConfig || storeSettings?.categoryCustomConfig;
                  const categoryOverrides = collectCategoryOverrides(activeConfigStr);

                  const activeCount = Object.values(categoryOverrides).filter((item: CategoryOverrideItem) => item.customImage || item.customTitle).length;

                  return (
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => setCatFilterMode("all")}
                        className={`px-3 py-1.5 rounded-xl text-[8.5px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap active:scale-95 ${
                          catFilterMode === "all"
                            ? "bg-[var(--gold)] text-black font-black shadow-sm"
                            : "bg-[var(--card-bg)] text-[var(--text)]/70 hover:text-[var(--gold)] border border-[var(--border)]"
                        }`}
                      >
                        All ({detectedCats.length})
                      </button>

                      <button
                        type="button"
                        onClick={() => setCatFilterMode("active")}
                        className={`px-3 py-1.5 rounded-xl text-[8.5px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap active:scale-95 ${
                          catFilterMode === "active"
                            ? "bg-green-600 text-white font-black shadow-sm"
                            : "bg-[var(--card-bg)] text-green-600 border border-green-500/30 hover:bg-green-500/10"
                        }`}
                      >
                        Custom Cover Active ({activeCount})
                      </button>
                    </div>
                  );
                })()}
              </div>

              <div className="space-y-3.5 max-h-[420px] overflow-y-auto no-scrollbar pr-1 border border-[var(--border)]/40 rounded-2xl p-2 bg-[var(--bg)]/20">
                {(() => {
                  const detectedCats: string[] = Array.from(
                    new Set(
                      (products || []).map((p: Product) => {
                        const rawCat = (p.category || "General").trim();
                        return rawCat.split(/[\/➔]/)[0].trim();
                      })
                    )
                  ).filter((item): item is string => Boolean(item));

                  const activeConfigStr = categoryCustomConfig || storeSettings?.categoryCustomConfig;
                  const categoryOverrides = collectCategoryOverrides(activeConfigStr);

                  const filteredCats = detectedCats.filter((catName: string) => {
                    const key = String(catName).trim().toLowerCase();
                    const override = categoryOverrides[key] || {};

                    if (catManagerSearch.trim()) {
                      const q = catManagerSearch.toLowerCase().trim();
                      if (!catName.toLowerCase().includes(q)) return false;
                    }

                    if (catFilterMode === "active") {
                      return Boolean(override.customImage || override.customTitle);
                    }

                    return true;
                  });

                  if (filteredCats.length === 0) {
                    return (
                      <div className="p-6 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl text-center text-[10px] text-[var(--muted)]">
                        No categories found matching criteria.
                      </div>
                    );
                  }

                  return filteredCats.map((catName: string) => {
                    const key = String(catName).trim().toLowerCase();
                    const currentOverride = categoryOverrides[key] || {};

                    return (
                      <div key={catName} className="p-4 bg-[var(--card-bg)] border border-[var(--border)]/80 rounded-2xl space-y-3 text-left">
                        <div className="flex justify-between items-center border-b border-[var(--border)]/30 pb-2">
                          <span className="font-serif text-xs font-bold text-[var(--gold)] uppercase">
                            📂 {catName}
                          </span>
                          <span className={`text-[8px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full ${
                            currentOverride.customImage ? "text-green-600 bg-green-500/10 border border-green-500/20" : "text-[var(--muted)] bg-[var(--bg)]"
                          }`}>
                            {currentOverride.customImage ? "Custom Cover Active" : "Auto Fallback Mode"}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="block text-[8px] uppercase font-bold text-[var(--muted)] mb-1">
                              Custom Cover Image (URL or Upload)
                            </label>
                            <div className="flex gap-1.5 items-center">
                              <input
                                type="url"
                                value={currentOverride.customImage || ""}
                                onChange={(e) => updateCategoryOverrideField(catName, "customImage", e.target.value.trim())}
                                placeholder="https://.../cover.jpg"
                                className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs focus:outline-none text-[var(--text)] font-mono min-w-0"
                              />
                              <label className="px-3 py-2 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--card-bg)] flex items-center gap-1">
                                <Upload size={9} />
                                {isUploadingCatCover === catName ? "..." : "Upload Cover"}
                                <input
                                  type="file"
                                  accept="image/*"
                                  disabled={isUploadingCatCover === catName}
                                  onChange={(e) => handleCategoryCoverUpload(catName, e)}
                                  className="hidden"
                                />
                              </label>
                            </div>

                            {currentOverride.customImage && (
                              <div className="mt-2 relative aspect-[16/9] w-28 rounded-xl overflow-hidden border border-[var(--border)] bg-black">
                                <img loading="lazy" decoding="async" src={currentOverride.customImage} alt="Cover Preview" className="w-full h-full object-cover" />
                              </div>
                            )}
                          </div>

                          <div>
                            <label className="block text-[8px] uppercase font-bold text-[var(--muted)] mb-1">
                              Custom Display Title
                            </label>
                            <input
                              type="text"
                              value={currentOverride.customTitle || ""}
                              onChange={(e) => updateCategoryOverrideField(catName, "customTitle", e.target.value.trim())}
                              placeholder={catName}
                              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs focus:outline-none text-[var(--text)] font-semibold"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
    </SettingsSection>
  );
}
