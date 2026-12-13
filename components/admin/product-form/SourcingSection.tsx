// components/admin/product-form/SourcingSection.tsx
"use client";

import React from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import type { SourcingStage } from "@/types/ecommerce";
import { formatCoordinates, isValidLatitude, isValidLongitude, newStageId } from "@/lib/sourcing";
import TranslationButton from "./TranslationButton";

// Section 10d: heritage GPS sourcing map stage editor. Every stage field is
// editable; the display coordinate string is always derived from the GPS
// numbers so it can never drift from the plotted map pin.
export default function SourcingSection() {
  const form = useProductFormStore();

  const updateStage = (idx: number, patch: Partial<SourcingStage>) =>
    form.setSourcingStagesInput((prev) =>
      prev.map((stage, i) => (i === idx ? { ...stage, ...patch } : stage))
    );

  const setCoordinates = (idx: number, latRaw: string, lngRaw: string) => {
    const lat = latRaw.trim() === "" ? undefined : Number(latRaw);
    const lng = lngRaw.trim() === "" ? undefined : Number(lngRaw);
    const patch: Partial<SourcingStage> = { lat, lng };
    if (isValidLatitude(lat) && isValidLongitude(lng)) patch.coordinates = formatCoordinates(lat, lng);
    updateStage(idx, patch);
  };

  const loadTemplate = () => {
    if (form.sourcingStagesInput.length > 0 && !window.confirm("Load template? This replaces all existing stages.")) {
      return;
    }
    form.setSourcingStagesInput([
      { id: newStageId(), phase: "Phase 1: Raw Fiber Harvesting", location: "Inner Mongolia, Gobi", coordinates: "43.80° N, 111.80° E", artisan: "Nomadic Herders Guild", carbonOffset: "Cruelty-Free Fibers", details: "Ultra-soft raw organic fibers ethically gathered during seasonal molt cycles.", lat: 43.8, lng: 111.8 },
      { id: newStageId(), phase: "Phase 2: Botanical Leather Tanning", location: "Tuscany, Italy", coordinates: "43.76° N, 11.25° E", artisan: "Tanner Matteo Ricci", carbonOffset: "Chemical-Free Tanning", details: "Full-grain hides cured using natural tree bark tannins for enduring luster.", lat: 43.76, lng: 11.25 },
      { id: newStageId(), phase: "Phase 3: Master Hand Assembly", location: "Florence Ateliers, Italy", coordinates: "43.76° N, 11.25° E", artisan: "Master Beatrice Gallo", carbonOffset: "Hand-Crafted Heritage", details: "Individual creations assembled and hand-stitched with unique serial tags.", lat: 43.76, lng: 11.25 },
    ]);
  };

  const addStage = () =>
    form.setSourcingStagesInput((prev) => [
      ...prev,
      { id: newStageId(), phase: `Phase ${prev.length + 1}: Custom Stage`, location: "", coordinates: "", artisan: "", carbonOffset: "", details: "", lat: undefined, lng: undefined },
    ]);

  const inputClass = "bg-[var(--bg)] border border-[var(--border)] rounded px-1.5 py-0.5 text-[9px] w-full";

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
                <TranslationButton field="sourcing" />
              </div>

              {form.sourcingEnabled && (
                <div className="space-y-2 animate-fadein pt-1">
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={loadTemplate}
                      className="text-[7px] uppercase font-bold text-[var(--gold)] border border-[var(--gold)]/30 px-2 py-0.5 rounded cursor-pointer"
                    >
                      + Load Template
                    </button>
                    <button
                      type="button"
                      onClick={addStage}
                      className="text-[7px] uppercase font-bold text-[var(--gold)] border border-[var(--gold)]/30 px-2 py-0.5 rounded cursor-pointer"
                    >
                      + Add Stage
                    </button>
                  </div>

                  {form.sourcingStagesInput.length > 0 && (
                    <div className="flex flex-col gap-2 max-h-64 overflow-y-auto no-scrollbar">
                      {form.sourcingStagesInput.map((stage: SourcingStage, sIdx: number) => (
                        <div key={stage.id ?? `stage-${sIdx}`} className="bg-[var(--card-bg)] border border-[var(--border)]/60 p-2 rounded-lg space-y-1 relative">
                          <button
                            type="button"
                            onClick={() => form.setSourcingStagesInput((prev) => prev.filter((_, i) => i !== sIdx))}
                            className="absolute top-1 right-1 text-red-500 font-bold text-xs cursor-pointer"
                            aria-label={`Remove stage ${sIdx + 1}`}
                          >
                            ×
                          </button>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={stage.phase}
                              onChange={(e) => updateStage(sIdx, { phase: e.target.value })}
                              placeholder="Phase Name"
                              className={inputClass}
                            />
                            <input
                              type="text"
                              value={stage.location}
                              onChange={(e) => updateStage(sIdx, { location: e.target.value })}
                              placeholder="Location (e.g., Tuscany, Italy)"
                              className={inputClass}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={stage.artisan}
                              onChange={(e) => updateStage(sIdx, { artisan: e.target.value })}
                              placeholder="Artisan / Guild Name"
                              className={inputClass}
                            />
                            <input
                              type="text"
                              value={stage.carbonOffset}
                              onChange={(e) => updateStage(sIdx, { carbonOffset: e.target.value })}
                              placeholder="Carbon / Eco Claim"
                              className={inputClass}
                            />
                          </div>
                          <textarea
                            value={stage.details}
                            onChange={(e) => updateStage(sIdx, { details: e.target.value })}
                            placeholder="Sourcing description shown on the storefront map..."
                            rows={2}
                            className={`${inputClass} resize-none`}
                          />
                          <div className="grid grid-cols-3 gap-1.5 items-center">
                            <input
                              type="number"
                              step="any"
                              min={-90}
                              max={90}
                              value={stage.lat ?? ""}
                              onChange={(e) => setCoordinates(sIdx, e.target.value, stage.lng?.toString() ?? "")}
                              placeholder="Lat (-90…90)"
                              className={inputClass}
                            />
                            <input
                              type="number"
                              step="any"
                              min={-180}
                              max={180}
                              value={stage.lng ?? ""}
                              onChange={(e) => setCoordinates(sIdx, stage.lat?.toString() ?? "", e.target.value)}
                              placeholder="Lng (-180…180)"
                              className={inputClass}
                            />
                            <span className="text-[7px] uppercase tracking-wider text-[var(--muted)] font-bold truncate" title="Derived from Lat/Lng">
                              {isValidLatitude(stage.lat) && isValidLongitude(stage.lng)
                                ? formatCoordinates(stage.lat, stage.lng)
                                : "GPS required"}
                            </span>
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
