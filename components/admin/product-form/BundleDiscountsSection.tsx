// components/admin/product-form/BundleDiscountsSection.tsx
"use client";

import React from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";

// Section 5a: optional duo/trio bundle discount configuration.
export default function BundleDiscountsSection() {
  const form = useProductFormStore();

  return (
            <div className="p-3 bg-[var(--bg)]/30 rounded-xl border border-[var(--border)]/40">
              <label className="flex items-center gap-2 cursor-pointer text-[10px] text-[var(--muted)] font-bold uppercase select-none">
                <input
                  type="checkbox"
                  checked={form.bundleEnabled}
                  onChange={(e) => form.setField("bundleEnabled", e.target.checked)}
                  className="accent-[var(--gold)] w-3.5 h-3.5 cursor-pointer"
                />
                Enable Bundle Discounts Section
              </label>

              {form.bundleEnabled && (
                <div className="grid grid-cols-2 gap-3 mt-2.5 animate-fadein">
                  <div>
                    <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                      Duo Discount (2 Items %)
                    </label>
                    <input
                      type="number"
                      value={form.duoDiscount === 0 ? "" : form.duoDiscount}
                      onChange={(e) => form.setField("duoDiscount", e.target.value === "" ? 0 : Math.min(100, Math.max(0, Number(e.target.value))))}
                      placeholder="10"
                      className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                      Trio Discount (3 Items %)
                    </label>
                    <input
                      type="number"
                      value={form.trioDiscount === 0 ? "" : form.trioDiscount}
                      onChange={(e) => form.setField("trioDiscount", e.target.value === "" ? 0 : Math.min(100, Math.max(0, Number(e.target.value))))}
                      placeholder="15"
                      className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px]"
                    />
                  </div>
                </div>
              )}
            </div>

  );
}
