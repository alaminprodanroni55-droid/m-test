// components/admin/product-form/DigitalPassportSection.tsx
"use client";

import React from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import TranslationButton from "./TranslationButton";

// Section 10c: digital passport & provenance metadata.
export default function DigitalPassportSection() {
  const form = useProductFormStore();

  // A passport with no provenance details has nothing to certify — warn live
  // and the save is blocked in useAdminProductWorkspace.
  const hasPassportDetails = Boolean(
    form.passportMfgDate.trim() ||
    form.passportFactory.trim() ||
    form.passportArtisan.trim() ||
    form.passportCertCode.trim()
  );
  const passportIncomplete = form.passportEnabled && !hasPassportDetails;

  return (
            <div className="p-3 bg-[var(--bg)]/30 rounded-xl border border-[var(--border)]/40 space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer text-[10px] uppercase font-bold text-[var(--gold)]">
                  <input
                    type="checkbox"
                    checked={form.passportEnabled}
                    onChange={(e) => form.setField("passportEnabled", e.target.checked)}
                    className="accent-[var(--gold)] w-3.5 h-3.5 cursor-pointer"
                  />
                  Enable Digital Passport &amp; Blockchain Provenance
                </label>
                <span className={`text-[7px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  passportIncomplete ? "bg-red-500/10 text-red-500" : form.passportEnabled ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                }`}>
                  {passportIncomplete ? "Needs details" : form.passportEnabled ? "Shown" : "Hidden"}
                </span>
                <TranslationButton field="passport" />
              </div>

              {passportIncomplete && (
                <p className="text-[8px] font-bold uppercase tracking-wider text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-2 py-1.5">
                  At least one provenance detail (date, atelier, artisan or certification code) is required to save with the passport enabled.
                </p>
              )}

              {form.passportEnabled && (
                <div className="grid grid-cols-2 gap-2 animate-fadein pt-1">
                  <input
                    type="text"
                    value={form.passportMfgDate}
                    onChange={(e) => form.setField("passportMfgDate", e.target.value)}
                    placeholder="Mfg Date (e.g. May 2026)"
                    className="bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px]"
                  />
                  <input
                    type="text"
                    value={form.passportFactory}
                    onChange={(e) => form.setField("passportFactory", e.target.value)}
                    placeholder="Atelier Location (Italy)"
                    className="bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px]"
                  />
                  <input
                    type="text"
                    value={form.passportArtisan}
                    onChange={(e) => form.setField("passportArtisan", e.target.value)}
                    placeholder="Master Artisan"
                    className="bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px]"
                  />
                  <input
                    type="text"
                    value={form.passportCertCode}
                    onChange={(e) => form.setField("passportCertCode", e.target.value)}
                    placeholder="Cert Code"
                    className="bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] font-mono"
                  />
                </div>
              )}
            </div>

  );
}
