// components/admin/product-form/TaxonomySection.tsx
"use client";

import React from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import { fieldLengthLimit } from "@/lib/i18n-content";
import type { SizeChartTemplate } from "@/types/ecommerce";
import TranslationButton from "./TranslationButton";

interface TaxonomySectionProps {
  existingCategories: string[];
  sizeCharts: SizeChartTemplate[];
}

// Section 3: category picker, promotional badge presets and sizing chart link.
export default function TaxonomySection({ existingCategories, sizeCharts }: TaxonomySectionProps) {
  const form = useProductFormStore();

  return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    Category (Select or Type)
                  </label>
                  <TranslationButton field="category" />
                </div>
                <input
                  type="text"
                  required
                  value={form.newCategory}
                  onChange={(e) => form.setField("newCategory", e.target.value)}
                  placeholder="e.g., Sneakers, Acoustics"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
                />
                <div className="flex gap-1 mt-1.5 flex-wrap">
                  {existingCategories.map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => form.setField("newCategory", cat)}
                      className="px-2 py-0.5 border border-[var(--border)] rounded-full text-[8px] text-[var(--muted)] hover:border-[var(--gold)] uppercase cursor-pointer"
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1">
                    Promotional Card Badge (Select or Type)
                  </label>
                  <TranslationButton field="badgeText" />
                </div>
                <input
                  type="text"
                  maxLength={fieldLengthLimit("badgeText")}
                  value={form.badgeText}
                  onChange={(e) => form.setField("badgeText", e.target.value)}
                  placeholder="e.g. New, Limited, Exclusive"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-xs text-[var(--text)] font-semibold focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  Quick Preset Badges
                </label>
                <div className="flex gap-1.5 flex-wrap pt-1">
                  {["New", "Limited", "Exclusive", "Handcrafted", "Private Drop"].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => form.setField("badgeText", form.badgeText === preset ? "" : preset)}
                      className={`px-2.5 py-1 rounded-lg border text-[8px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        form.badgeText === preset
                          ? "border-[var(--gold)] bg-[var(--gold)] text-black font-black shadow-sm"
                          : "border-[var(--border)] text-[var(--muted)] hover:border-[var(--gold)] bg-[var(--bg)]"
                      }`}
                    >
                      {preset} {form.badgeText === preset ? "✓" : "+"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  Sizing Chart Template (Optional)
                </label>
                <select
                  value={form.selectedSizeChartId}
                  onChange={(e) => form.setField("selectedSizeChartId", e.target.value)}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[10px] text-[var(--text)] focus:outline-none cursor-pointer"
                >
                  <option value="">No Sizing Guide / Default Legacy</option>
                  {sizeCharts.map((chart: SizeChartTemplate) => (
                    <option key={chart.id} value={chart.id}>
                      {chart.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
  );
}
