// components/admin/product-form/ProductTabsSection.tsx
"use client";

import React from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import { newRowId } from "@/lib/form-ids";
import TranslationButton from "./TranslationButton";

// Section 4b: additional dynamic tab title/content pairs.
export default function ProductTabsSection() {
  const form = useProductFormStore();

  return (
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold">
                  Additional Dynamic Tabs ({form.productTabs.length})
                </label>
                <div className="flex gap-1 items-center">
                  <TranslationButton field="tabs" />
                  <button
                  type="button"
                  onClick={() => form.setProductTabs((prev) => [...prev, { id: newRowId("tab"), title: "", content: "" }])}
                  className="text-[8px] uppercase tracking-widest text-[var(--gold)] border border-[var(--gold)]/30 px-2 py-0.5 rounded hover:bg-[var(--gold)]/10 cursor-pointer"
                >
                  + Add Tab
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2 max-h-36 overflow-y-auto no-scrollbar">
                {form.productTabs.map((tab, idx: number) => (
                  <div key={tab.id ?? `tab-${idx}`} className="bg-[var(--bg)]/50 border border-[var(--border)]/40 p-2.5 rounded-xl flex flex-col gap-1.5 relative">
                    <button
                      type="button"
                      onClick={() => form.setProductTabs((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-2 right-2 text-red-500 hover:text-red-700 font-bold cursor-pointer"
                    >
                      ×
                    </button>
                    <input
                      type="text"
                      required
                      value={tab.title}
                      onChange={(e) => {
                        form.setProductTabs((prev) => {
                          const updated = [...prev];
                          updated[idx].title = e.target.value;
                          return updated;
                        });
                      }}
                      placeholder="Tab Title (e.g. Warranty)"
                      className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] font-bold uppercase"
                    />
                    <textarea
                      rows={1}
                      required
                      value={tab.content}
                      onChange={(e) => {
                        form.setProductTabs((prev) => {
                          const updated = [...prev];
                          updated[idx].content = e.target.value;
                          return updated;
                        });
                      }}
                      placeholder="Tab Description"
                      className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] resize-none"
                    />
                  </div>
                ))}
              </div>
            </div>
  );
}
