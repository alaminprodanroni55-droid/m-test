// components/admin/product-form/StatusFlagsSection.tsx
"use client";

import React from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";

// Section 7: flash sale / trending / deal-of-the-day promotion flags.
export default function StatusFlagsSection() {
  const form = useProductFormStore();

  return (
          <div className="space-y-3 border-t border-[var(--border)]/60 pt-4">
            <span className="text-[9px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block border-b border-[var(--border)]/40 pb-1">
              7. Promotional Badges &amp; Status
            </span>

            <div className="grid grid-cols-3 gap-2 select-none">
              <label className="flex items-center gap-2 cursor-pointer text-[10px] text-[var(--muted)] font-bold uppercase">
                <input
                  type="checkbox"
                  checked={form.isFlashSale}
                  onChange={(e) => form.setField("isFlashSale", e.target.checked)}
                  className="accent-[var(--gold)] w-3.5 h-3.5"
                />
                Flash Sale
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-[10px] text-[var(--muted)] font-bold uppercase">
                <input
                  type="checkbox"
                  checked={form.isTrending}
                  onChange={(e) => form.setField("isTrending", e.target.checked)}
                  className="accent-[var(--gold)] w-3.5 h-3.5"
                />
                Trending Now
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-[10px] text-[var(--muted)] font-bold uppercase">
                <input
                  type="checkbox"
                  checked={form.isDealOfTheDay}
                  onChange={(e) => form.setField("isDealOfTheDay", e.target.checked)}
                  className="accent-[var(--gold)] w-3.5 h-3.5"
                />
                Deal of Day
              </label>
            </div>
          </div>
  );
}
