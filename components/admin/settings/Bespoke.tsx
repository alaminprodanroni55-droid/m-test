// components/admin/settings/Bespoke.tsx
// Settings accordion block 4: Personalization & Tailoring Fees.
"use client";

import React from "react";
import SettingsSection from "./SettingsSection";

interface BespokeSectionProps {
  open: boolean;
  onToggle: () => void;
  monogramFee: number;
  setMonogramFee: (val: number) => void;
  mtmPercent: number;
  setMtmPercent: (val: number) => void;
  currencySymbol: string;
}

export default function BespokeSection({ open, onToggle, monogramFee, setMonogramFee, mtmPercent, setMtmPercent, currencySymbol }: BespokeSectionProps) {
  return (
    <SettingsSection
      n={4}
      tag="Bespoke Pricing"
      title="Personalization & Tailoring Fees"
      tagClass="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block"
      open={open}
      onToggle={onToggle}
    >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                    Signature Monogram Fee ({currencySymbol})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={monogramFee}
                    onChange={(e) => setMonogramFee(Number(e.target.value))}
                    placeholder="e.g. 15"
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] font-mono font-bold focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>

                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                    Made-to-Measure (MTM) Premium Rate (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={mtmPercent}
                    onChange={(e) => setMtmPercent(Number(e.target.value))}
                    placeholder="e.g. 25"
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] font-mono font-bold focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
              </div>
    </SettingsSection>
  );
}
