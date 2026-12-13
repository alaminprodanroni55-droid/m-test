// components/admin/product-form/SkuMatrixSection.tsx
"use client";

import React, { useMemo } from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import { AlertTriangle } from "lucide-react";

// Section 2c: generated SKU combination matrix with inline price/stock editing.
export default function SkuMatrixSection() {
  const form = useProductFormStore();

  // Mirrors the fingerprint generateSKUMatrix stores at generation time —
  // a mismatch means variants/attributes changed after the matrix was built.
  const isStale = useMemo(() => {
    if (form.skuMatrix.length === 0 || !form.skuMatrixFingerprint) return false;
    const fingerprint = JSON.stringify({
      attrs: form.formAttributes.map((a) => {
        const values = a.valuesString.split(",").map((s) => s.trim()).filter(Boolean);
        return [a.name, values];
      }),
      variants: form.variants.map((v) => [v.color, v.price ?? "", v.oldPrice ?? "", v.stock ?? ""]),
      newSku: form.newSku,
      newPrice: form.newPrice,
    });
    return fingerprint !== form.skuMatrixFingerprint;
  }, [form.skuMatrix, form.skuMatrixFingerprint, form.formAttributes, form.variants, form.newSku, form.newPrice]);

  // Regenerating rebuilds every row from the current variants/attributes,
  // discarding manual price/stock edits — ask before destroying work.
  const handleGenerate = () => {
    if (form.skuMatrix.length > 0 && !window.confirm("Auto-generate will replace the current matrix, including manual price and stock edits. Continue?")) {
      return;
    }
    form.generateSKUMatrix();
  };

  return (
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold">
                  Pricing &amp; Stock Combo Matrix ({form.skuMatrix.length})
                </label>
                <button
                  type="button"
                  onClick={handleGenerate}
                  className="text-[8px] uppercase tracking-widest text-black bg-[var(--gold)] px-2.5 py-1 rounded font-bold hover:bg-white transition-colors cursor-pointer"
                >
                  Auto-Generate Combo Matrix
                </button>
              </div>

              {isStale && (
                <div className="flex items-center gap-1.5 p-2 mb-2 bg-amber-500/10 border border-amber-500/30 rounded-lg text-[8px] uppercase tracking-wider font-bold text-amber-500">
                  <AlertTriangle size={11} className="shrink-0" />
                  Matrix out of date — variants or attributes changed after generation. Regenerate to sync (manual edits will be lost).
                </div>
              )}

              {form.skuMatrix.length > 0 ? (
                <div className="max-h-40 overflow-y-auto no-scrollbar border border-[var(--border)]/50 rounded-xl">
                  <table className="w-full text-left border-collapse text-[9px]">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[var(--gold)] bg-[var(--bg)]/50 uppercase font-semibold">
                        <th className="py-2 px-3">Combination</th>
                        <th className="py-2 px-3">Price ($)</th>
                        <th className="py-2 px-3">Old Price ($)</th>
                        <th className="py-2 px-3">Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]/30 font-light">
                      {form.skuMatrix.map((item, idx: number) => (
                        <tr key={item.id ?? `sku-${idx}`} className="hover:bg-[var(--bg)]/10">
                          <td className="py-2 px-3 font-mono text-[9px] text-[var(--text)]">
                            Color:{item.color},{" "}
                            {Object.entries(item.specs || {})
                              .map(([k, v]) => `${k}:${v}`)
                              .join(", ")}
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              required
                              value={Number(item.price) === 0 ? "" : item.price}
                              onChange={(e) => {
                                const val = e.target.value;
                                const updated = [...form.skuMatrix];
                                updated[idx].price = val === "" ? 0 : Math.max(0, Number(val));
                                form.setSkuMatrix(updated);
                              }}
                              className="w-16 bg-[var(--bg)] border border-[var(--border)] rounded px-1.5 py-0.5 focus:outline-none"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={item.oldPrice === undefined || Number(item.oldPrice) === 0 ? "" : item.oldPrice}
                              onChange={(e) => {
                                const val = e.target.value;
                                const updated = [...form.skuMatrix];
                                updated[idx].oldPrice = val === "" ? undefined : Math.max(0, Number(val));
                                form.setSkuMatrix(updated);
                              }}
                              placeholder="None"
                              className="w-16 bg-[var(--bg)] border border-[var(--border)] rounded px-1.5 py-0.5 focus:outline-none"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min={0}
                              value={item.stock !== undefined && item.stock !== null ? item.stock : 0}
                              onChange={(e) => {
                                const val = e.target.value;
                                const updated = [...form.skuMatrix];
                                updated[idx].stock = val === "" ? 0 : Math.max(0, Number(val));
                                form.setSkuMatrix(updated);
                              }}
                              className="w-16 bg-[var(--bg)] border border-[var(--border)] rounded px-1.5 py-0.5 focus:outline-none font-mono font-bold text-[var(--text)]"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-3 border border-dashed border-[var(--border)] rounded-xl text-center text-[8px] text-[var(--muted)] uppercase tracking-wide bg-[var(--bg)]/15">
                  Click auto-generate to create combination rows.
                </div>
              )}
            </div>
  );
}
