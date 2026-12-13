// components/admin/product-form/BasicInfoSection.tsx
"use client";

import React from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import { fieldLengthLimit } from "@/lib/i18n-content";
import TranslationButton from "./TranslationButton";

// Section 1: product title, SKU, pricing, summary description.
export default function BasicInfoSection() {
  const form = useProductFormStore();

  return (
    <>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    Product Title
                  </label>
                  <TranslationButton field="title" />
                </div>
                <input
                  type="text"
                  required
                  maxLength={fieldLengthLimit("title")}
                  value={form.newTitle}
                  onChange={(e) => form.setField("newTitle", e.target.value)}
                  placeholder="e.g., Silk Summer Scarf"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  SKU ID (Optional)
                </label>
                <input
                  type="text"
                  value={form.newSku}
                  onChange={(e) => form.setField("newSku", e.target.value)}
                  placeholder="e.g., SK-9812"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  Base Price ($)
                </label>
                <input
                  type="number"
                  required
                  value={form.newPrice}
                  onChange={(e) => form.setField("newPrice", e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="e.g., 150"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none font-bold"
                />
              </div>
              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  Old Price ($)
                </label>
                <input
                  type="number"
                  value={form.newOldPrice || ""}
                  onChange={(e) => form.setField("newOldPrice", e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="Optional"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1">
                  Reserved in 24h Count
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.soldLast24h ?? ""}
                  onChange={(e) => form.setField("soldLast24h", e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="e.g. 15"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none font-bold font-mono"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  Short Description / Summary
                </label>
                <TranslationButton field="details" />
              </div>
              <textarea
                rows={3}
                value={form.newDetails || ""}
                onChange={(e) => form.setField("newDetails", e.target.value)}
                placeholder="Detailed description of craftsmanship, materials, and silhouette..."
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md p-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none font-light leading-relaxed"
              />
            </div>
          </div>
    </>
  );
}
