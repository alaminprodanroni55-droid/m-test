// components/admin/settings/BankWire.tsx
// Settings accordion block 6: Store Official Bank Account Details.
"use client";

import React from "react";
import SettingsSection from "./SettingsSection";

interface BankWireSectionProps {
  open: boolean;
  onToggle: () => void;
  bankName: string;
  setBankName: (val: string) => void;
  bankAccName: string;
  setBankAccName: (val: string) => void;
  bankAccNumber: string;
  setBankAccNumber: (val: string) => void;
  bankRoutingSwift: string;
  setBankRoutingSwift: (val: string) => void;
  bankInstructions: string;
  setBankInstructions: (val: string) => void;
}

export default function BankWireSection({ open, onToggle, bankName, setBankName, bankAccName, setBankAccName, bankAccNumber, setBankAccNumber, bankRoutingSwift, setBankRoutingSwift, bankInstructions, setBankInstructions }: BankWireSectionProps) {
  return (
    <SettingsSection
      n={6}
      tag="Wire Transfer"
      title="Store Official Bank Account Details"
      tagClass="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block"
      open={open}
      onToggle={onToggle}
    >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. City Bank PLC"
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>

                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    Account Holder Name
                  </label>
                  <input
                    type="text"
                    value={bankAccName}
                    onChange={(e) => setBankAccName(e.target.value)}
                    placeholder="e.g. Maison Holdings Ltd"
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    Account Number
                  </label>
                  <input
                    type="text"
                    value={bankAccNumber}
                    onChange={(e) => setBankAccNumber(e.target.value)}
                    placeholder="e.g. 1203948572001"
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono font-bold text-[var(--gold)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>

                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    Routing / SWIFT Code
                  </label>
                  <input
                    type="text"
                    value={bankRoutingSwift}
                    onChange={(e) => setBankRoutingSwift(e.target.value)}
                    placeholder="e.g. CIBLBDDH"
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  Deposit Instructions
                </label>
                <textarea
                  rows={2}
                  value={bankInstructions}
                  onChange={(e) => setBankInstructions(e.target.value)}
                  placeholder="e.g. Please transfer the amount and upload your deposit slip at checkout."
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl p-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none"
                />
              </div>
    </SettingsSection>
  );
}
