// components/admin/product-form/PersonalizationSection.tsx
"use client";

import React from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";

// Section 6: gift wrap, monogram stamping hotspot and made-to-measure flags.
export default function PersonalizationSection() {
  const form = useProductFormStore();

  // Sets the monogram hotspot coordinates based on a click on the variant preview image.
  const handleImageCoordinateSelect = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
    const yPercent = ((e.clientY - rect.top) / rect.height) * 100;
    form.setField("monogramX", Math.round(xPercent));
    form.setField("monogramY", Math.round(yPercent));
  };

  return (
          <div className="space-y-3 border-t border-[var(--border)]/60 pt-4">
            <span className="text-[9px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block border-b border-[var(--border)]/40 pb-1">
              6. Personalization &amp; Bespoke Tailoring
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <label className="flex items-center gap-2 cursor-pointer text-[10px] text-[var(--muted)] font-bold uppercase select-none">
                <input
                  type="checkbox"
                  checked={form.giftWrapAllowed}
                  onChange={(e) => form.setField("giftWrapAllowed", e.target.checked)}
                  className="accent-[var(--gold)] w-3.5 h-3.5"
                />
                Complimentary Gift Wrap
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-[10px] text-[var(--muted)] font-bold uppercase select-none">
                <input
                  type="checkbox"
                  checked={form.monogramAllowed}
                  onChange={(e) => {
                    form.setField("monogramAllowed", e.target.checked);
                    if (!e.target.checked) {
                      form.setField("monogramX", undefined);
                      form.setField("monogramY", undefined);
                    }
                  }}
                  className="accent-[var(--gold)] w-3.5 h-3.5"
                />
                Signature Gold Monogram
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-[10px] text-[var(--muted)] font-bold uppercase select-none">
                <input
                  type="checkbox"
                  checked={form.mtmAllowed}
                  onChange={(e) => form.setField("mtmAllowed", e.target.checked)}
                  className="accent-[var(--gold)] w-3.5 h-3.5"
                />
                Bespoke Made-to-Measure
              </label>
            </div>

            {/* Monogram Hotspot Visual Configurator */}
            {form.monogramAllowed && (
              <div className="p-3.5 bg-[var(--bg)]/50 rounded-xl border border-[var(--border)]/40 animate-fadein space-y-3">
                <span className="text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold block">
                  Monogram Stamping Hotspot Setup (Click on preview to set stamp position)
                </span>

                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <div
                    onClick={handleImageCoordinateSelect}
                    className="relative aspect-square w-36 rounded-xl overflow-hidden border border-dashed border-[var(--border)] cursor-crosshair bg-[var(--card-bg)] shrink-0"
                  >
                    <img loading="lazy" decoding="async"
                      src={form.variants[0]?.image || "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600"}
                      alt="Stamping Preview"
                      className="w-full h-full object-cover pointer-events-none select-none"
                    />

                    {form.monogramX !== undefined && form.monogramY !== undefined && (
                      <div
                        style={{
                          left: `${form.monogramX}%`,
                          top: `${form.monogramY}%`,
                          width: `${form.monogramWidth}%`,
                          transform: `translate(-50%, -50%) rotate(${form.monogramRotation}deg)`,
                        }}
                        className="absolute h-4 border border-dashed border-[var(--gold)] bg-[var(--gold)]/10 rounded flex items-center justify-center -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                      >
                        <span className="text-[6px] text-[var(--gold)] font-bold uppercase">STAMP</span>
                      </div>
                    )}
                  </div>

                  {form.monogramX !== undefined && (
                    <div className="flex-1 w-full space-y-3 text-xs">
                      <div>
                        <label className="flex justify-between text-[8px] uppercase font-bold text-[var(--muted)] mb-0.5">
                          <span>Hotspot Width ({form.monogramWidth}%)</span>
                        </label>
                        <input
                          type="range"
                          min={10}
                          max={60}
                          value={form.monogramWidth}
                          onChange={(e) => form.setField("monogramWidth", Number(e.target.value))}
                          className="w-full accent-[var(--gold)] cursor-pointer"
                        />
                      </div>

                      <div>
                        <label className="flex justify-between text-[8px] uppercase font-bold text-[var(--muted)] mb-0.5">
                          <span>Rotation Angle ({form.monogramRotation}°)</span>
                        </label>
                        <input
                          type="range"
                          min={-90}
                          max={90}
                          value={form.monogramRotation}
                          onChange={(e) => form.setField("monogramRotation", Number(e.target.value))}
                          className="w-full accent-[var(--gold)] cursor-pointer"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
  );
}
