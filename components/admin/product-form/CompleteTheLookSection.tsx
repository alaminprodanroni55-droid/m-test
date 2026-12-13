// components/admin/product-form/CompleteTheLookSection.tsx
"use client";

import React from "react";
import { useMemo, useState } from "react";
import { Upload, Search } from "lucide-react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import { useFeedback } from "@/context/FeedbackContext";
import type { Product } from "@/types/ecommerce";
import { uploadFile } from "./uploadFile";
import TranslationButton from "./TranslationButton";

interface CompleteTheLookSectionProps {
  products: Product[];
}

// Section 5b: complete-the-look (mix & match) editorial configuration.
export default function CompleteTheLookSection({ products }: CompleteTheLookSectionProps) {
  const form = useProductFormStore();
  const { showToast } = useFeedback();

  const [isUploadingMamImg, setIsUploadingMamImg] = useState(false);

  // Search results for the complete-the-look (mix and match) product search.
  const mamSearchResults = useMemo(() => {
    if (!form.mamSearch.trim()) return [];
    const query = form.mamSearch.toLowerCase().trim();
    return products.filter(
      (p) =>
        p.id !== form.editingProduct?.id &&
        (p.title.toLowerCase().includes(query) || p.sku?.toLowerCase().includes(query))
    );
  }, [products, form.mamSearch, form.editingProduct]);

  // Handles uploading a model image for the complete-the-look section.
  const handleMamImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingMamImg(true);

    const uploadedUrl = await uploadFile(file, "lookbook");
    if (uploadedUrl) {
      form.setField("mamImage", uploadedUrl);
      showToast("Styling model photo uploaded!", "success");
    } else {
      showToast("Failed to upload styling model photo.", "error");
    }

    setIsUploadingMamImg(false);
    e.target.value = "";
  };

  return (
            <div className="p-3.5 bg-[var(--bg)]/30 rounded-2xl border border-[var(--border)]/40 space-y-3">
              <label className="flex items-center gap-2 cursor-pointer text-[10px] text-[var(--gold)] font-bold uppercase select-none">
                <input
                  type="checkbox"
                  checked={form.mamEnabled}
                  onChange={(e) => form.setField("mamEnabled", e.target.checked)}
                  className="accent-[var(--gold)] w-3.5 h-3.5 cursor-pointer"
                />
                Enable Complete the Look Section
              </label>

              {form.mamEnabled && (
                <div className="space-y-3 animate-fadein">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label className="block text-[7px] uppercase font-bold text-[var(--muted)] mb-0.5">Look Title</label>
                        <TranslationButton field="mamTitle" />
                      </div>
                      <input
                        type="text"
                        required
                        value={form.mamTitle}
                        onChange={(e) => form.setField("mamTitle", e.target.value)}
                        placeholder="e.g. High-Fidelity Set"
                        className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2.5 py-1.5 text-[10px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[7px] uppercase font-bold text-[var(--muted)] mb-0.5">Discount (%)</label>
                      <input
                        type="number"
                        required
                        value={form.mamDiscount}
                        onChange={(e) => form.setField("mamDiscount", e.target.value === "" ? 0 : Math.min(100, Math.max(0, Number(e.target.value))))}
                        placeholder="8"
                        className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2.5 py-1.5 text-[10px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[7px] uppercase font-bold text-[var(--muted)] mb-1">
                      Model / Desk Setup Image (URL or Upload)
                    </label>
                    <div className="flex gap-1.5 items-center">
                      <input
                        type="url"
                        required
                        value={form.mamImage}
                        onChange={(e) => form.setField("mamImage", e.target.value)}
                        placeholder="https://.../model.jpg"
                        className="flex-1 bg-[var(--card-bg)] border border-[var(--border)] rounded px-2.5 py-1.5 text-[10px] text-[var(--text)] font-mono"
                      />
                      <label className="px-3 py-1.5 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded cursor-pointer transition-all shrink-0 bg-[var(--card-bg)] flex items-center gap-1">
                        <Upload size={10} />
                        {isUploadingMamImg ? "..." : "Upload Photo"}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isUploadingMamImg}
                          onChange={handleMamImageUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {form.mamImage && (
                      <div className="mt-2 relative aspect-[16/9] w-28 rounded-xl overflow-hidden border border-[var(--border)] bg-black">
                        <img loading="lazy" decoding="async" src={form.mamImage} alt="Styling Model Preview" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[7px] uppercase font-bold text-[var(--muted)] mb-0.5">Designer Note / Quote (Optional)</label>
                      <TranslationButton field="mamQuote" />
                    </div>
                    <input
                      type="text"
                      value={form.mamQuote}
                      onChange={(e) => form.setField("mamQuote", e.target.value)}
                      placeholder="e.g. A curated editorial styling selected by Maison..."
                      className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2.5 py-1.5 text-[10px] italic"
                    />
                  </div>

                  {/* Complementary Products Search */}
                  <div className="relative">
                    <label className="block text-[7px] uppercase font-bold text-[var(--muted)] mb-0.5">Link Complementary Products</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={form.mamSearch}
                        onChange={(e) => form.setField("mamSearch", e.target.value)}
                        placeholder="Search products..."
                        className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1.5 text-[10px] pl-7"
                      />
                      <Search size={10} className="absolute left-2 top-2.5 text-[var(--muted)]" />
                    </div>

                    {mamSearchResults.length > 0 && (
                      <div className="absolute left-0 right-0 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl mt-1 max-h-32 overflow-y-auto z-50 shadow-xl no-scrollbar divide-y divide-[var(--border)]/40">
                        {mamSearchResults.map((p: Product) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              form.setMamSelectedIds((prev) => [...prev, p.id]);
                              form.setField("mamSearch", "");
                            }}
                            className="w-full text-left px-2.5 py-1.5 hover:bg-[var(--gold)]/10 text-[9px] uppercase font-bold text-[var(--text)] flex justify-between cursor-pointer"
                          >
                            <span>{p.title}</span>
                            <span className="text-[var(--gold)]">${p.price}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {form.mamSelectedIds.map((id: number) => {
                        const p = products.find((prod: Product) => prod.id === id);
                        if (!p) return null;
                        return (
                          <span key={id} className="inline-flex items-center gap-1 text-[8px] uppercase font-bold text-[var(--gold)] border border-[var(--gold)]/30 bg-[var(--gold)]/5 px-2 py-0.5 rounded-full">
                            {p.title}
                            <button
                              type="button"
                              onClick={() => form.setMamSelectedIds((prev) => prev.filter((item) => item !== id))}
                              className="text-red-500 font-bold cursor-pointer text-[10px] ml-0.5"
                            >
                              ×
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
  );
}
