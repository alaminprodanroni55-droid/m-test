// components/admin/product-form/SourcingSection.tsx
"use client";

import React from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import type { SourcingStage } from "@/types/ecommerce";

// Section 10d: heritage GPS sourcing map stage editor.
export default function SourcingSection() {
  const form = useProductFormStore();

  return (
            <div className="p-3 bg-[var(--bg)]/30 rounded-xl border border-[var(--border)]/40 space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer text-[10px] uppercase font-bold text-[var(--gold)]">
                  <input
                    type="checkbox"
                    checked={form.sourcingEnabled}
                    onChange={(e) => form.setField("sourcingEnabled", e.target.checked)}
                    className="accent-[var(--gold)] w-3.5 h-3.5 cursor-pointer"
                  />
                  Enable Heritage GPS Sourcing Map
                </label>
                <span className={`text-[7px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  form.sourcingEnabled ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                }`}>
                  {form.sourcingEnabled ? "Shown" : "Hidden"}
                </span>
              </div>

              {form.sourcingEnabled && (
                <div className="space-y-2 animate-fadein pt-1">
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        form.setSourcingStagesInput([
                          {
                            phase: "Phase 1: Raw Fiber Harvesting",
                            location: "Inner Mongolia, Gobi",
                            coordinates: "43.80° N, 111.80° E",
                            artisan: "Nomadic Herders Guild",
                            carbonOffset: "Cruelty-Free Fibers",
                            details: "Ultra-soft raw organic fibers ethically gathered during seasonal molt cycles.",
                            lat: 43.8,
                            lng: 111.8,
                          },
                          {
                            phase: "Phase 2: Botanical Leather Tanning",
                            location: "Tuscany, Italy",
                            coordinates: "43.76° N, 11.25° E",
                            artisan: "Tanner Matteo Ricci",
                            carbonOffset: "Chemical-Free Tanning",
                            details: "Full-grain hides cured using natural tree bark tannins for enduring luster.",
                            lat: 43.76,
                            lng: 11.25,
                          },
                          {
                            phase: "Phase 3: Master Hand Assembly",
                            location: "Florence Ateliers, Italy",
                            coordinates: "43.76° N, 11.25° E",
                            artisan: "Master Beatrice Gallo",
                            carbonOffset: "Hand-Crafted Heritage",
                            details: "Individual creations assembled and hand-stitched with unique serial tags.",
                            lat: 43.76,
                            lng: 11.25,
                          },
                        ])
                      }
                      className="text-[7px] uppercase font-bold text-[var(--gold)] border border-[var(--gold)]/30 px-2 py-0.5 rounded cursor-pointer"
                    >
                      + Load Template
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        form.setSourcingStagesInput((prev) => [
                          ...prev,
                          {
                            phase: `Phase ${prev.length + 1}: Custom Stage`,
                            location: "Location Name",
                            coordinates: "00.00° N, 00.00° E",
                            artisan: "Artisan Name",
                            carbonOffset: "Eco Verified",
                            details: "Write sourcing description...",
                            lat: 43.76,
                            lng: 11.25,
                          },
                        ])
                      }
                      className="text-[7px] uppercase font-bold text-[var(--gold)] border border-[var(--gold)]/30 px-2 py-0.5 rounded cursor-pointer"
                    >
                      + Add Stage
                    </button>
                  </div>

                  {form.sourcingStagesInput.length > 0 && (
                    <div className="flex flex-col gap-2 max-h-48 overflow-y-auto no-scrollbar">
                      {form.sourcingStagesInput.map((stage: SourcingStage, sIdx: number) => (
                        <div key={sIdx} className="bg-[var(--card-bg)] border border-[var(--border)]/60 p-2 rounded-lg space-y-1 relative">
                          <button
                            type="button"
                            onClick={() => form.setSourcingStagesInput((prev) => prev.filter((_, i) => i !== sIdx))}
                            className="absolute top-1 right-1 text-red-500 font-bold text-xs cursor-pointer"
                          >
                            ×
                          </button>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={stage.phase}
                              onChange={(e) => {
                                form.setSourcingStagesInput((prev) => {
                                  const updated = [...prev];
                                  updated[sIdx].phase = e.target.value;
                                  return updated;
                                });
                              }}
                              placeholder="Phase Name"
                              className="bg-[var(--bg)] border border-[var(--border)] rounded px-1.5 py-0.5 text-[9px]"
                            />
                            <input
                              type="text"
                              value={stage.location}
                              onChange={(e) => {
                                form.setSourcingStagesInput((prev) => {
                                  const updated = [...prev];
                                  updated[sIdx].location = e.target.value;
                                  return updated;
                                });
                              }}
                              placeholder="Location"
                              className="bg-[var(--bg)] border border-[var(--border)] rounded px-1.5 py-0.5 text-[9px]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
  );
}
