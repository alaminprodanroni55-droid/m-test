// components/admin/product-form/FbtSection.tsx
"use client";

import React from "react";
import { Search } from "lucide-react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import type { Product } from "@/types/ecommerce";

interface FbtSectionProps {
  products: Product[];
}

// Section 8: frequently-bought-together cross-sell product tagging.
export default function FbtSection({ products }: FbtSectionProps) {
  const form = useProductFormStore();

  return (
          <div className="space-y-3 border-t border-[var(--border)]/60 pt-4">
            <span className="text-[9px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block border-b border-[var(--border)]/40 pb-1">
              8. Cross-Sell &amp; Recommended Accessories ({form.fbtSelectedIds.length} Tagged)
            </span>

            <div className="relative">
              <input
                type="text"
                value={form.fbtSearchQuery}
                onChange={(e) => form.setField("fbtSearchQuery", e.target.value)}
                placeholder="Search catalog products to link as Cross-Sell..."
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none pl-8"
              />
              <Search size={11} className="absolute left-3 top-3 text-[var(--muted)]" />

              {form.fbtSearchQuery.trim() && (
                <div className="absolute left-0 right-0 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl mt-1 max-h-32 overflow-y-auto z-50 shadow-xl divide-y divide-[var(--border)]/40 no-scrollbar">
                  {products
                    .filter(
                      (p: Product) =>
                        p.id !== form.editingProduct?.id &&
                        !form.fbtSelectedIds.includes(p.id) &&
                        p.title.toLowerCase().includes(form.fbtSearchQuery.toLowerCase())
                    )
                    .map((p: Product) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          form.setFbtSelectedIds((prev) => [...prev, p.id]);
                          form.setField("fbtSearchQuery", "");
                        }}
                        className="w-full text-left px-3 py-1.5 hover:bg-[var(--gold)]/10 text-[9px] uppercase font-bold text-[var(--text)] flex justify-between cursor-pointer"
                      >
                        <span>{p.title}</span>
                        <span className="text-[var(--gold)] font-mono">${p.price}</span>
                      </button>
                    ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-1 mt-1.5">
              {form.fbtSelectedIds.map((id: number) => {
                const p = products.find((prod: Product) => prod.id === id);
                if (!p) return null;
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1.5 text-[8px] uppercase tracking-widest text-[var(--gold)] border border-[var(--gold)]/30 bg-[var(--gold)]/10 px-2.5 py-0.5 rounded-full font-bold"
                  >
                    {p.title} (${p.price})
                    <button
                      type="button"
                      onClick={() => form.setFbtSelectedIds((prev) => prev.filter((itemId) => itemId !== id))}
                      className="text-red-500 font-bold text-xs ml-1 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
  );
}
