// components/admin/product-form/FormAttributesSection.tsx
"use client";

import React from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import { newRowId } from "@/lib/form-ids";

// Section 2b: spec attribute rows feeding the combo matrix generator.
export default function FormAttributesSection() {
  const form = useProductFormStore();

  return (
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold">
                  Specs Attributes ({form.formAttributes.length})
                </label>
                <button
                  type="button"
                  onClick={() => form.setFormAttributes((prev) => [...prev, { id: newRowId("attr"), name: "", valuesString: "" }])}
                  className="text-[8px] uppercase tracking-widest text-[var(--gold)] border border-[var(--gold)]/30 px-2 py-0.5 rounded hover:bg-[var(--gold)]/10 cursor-pointer"
                >
                  + Add Attribute
                </button>
              </div>

              <div className="flex flex-col gap-2 max-h-36 overflow-y-auto no-scrollbar">
                {form.formAttributes.map((attr, idx: number) => (
                  <div key={attr.id ?? `attr-${idx}`} className="flex gap-2 items-center bg-[var(--bg)]/40 p-2 rounded-xl border border-[var(--border)]/30">
                    <input
                      type="text"
                      value={attr.name}
                      onChange={(e) => {
                        form.setFormAttributes((prev) => {
                          const updated = [...prev];
                          updated[idx].name = e.target.value;
                          return updated;
                        });
                      }}
                      placeholder="Name (e.g. Size)"
                      className="w-1/3 bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] text-[var(--text)] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={attr.valuesString}
                      onChange={(e) => {
                        form.setFormAttributes((prev) => {
                          const updated = [...prev];
                          updated[idx].valuesString = e.target.value;
                          return updated;
                        });
                      }}
                      placeholder="Values (S, M, L, XL)"
                      className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] text-[var(--text)] focus:outline-none"
                    />
                    {form.formAttributes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => form.setFormAttributes((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-red-500 hover:text-red-700 text-xs font-bold cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

  );
}
