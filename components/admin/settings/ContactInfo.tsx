// components/admin/settings/ContactInfo.tsx
// Settings accordion block 14: Contact Information & Physical Address.
"use client";

import React from "react";
import SettingsSection from "./SettingsSection";

interface ContactInfoSectionProps {
  open: boolean;
  onToggle: () => void;
  supportEmail: string;
  setSupportEmail: (val: string) => void;
  contactPhone: string;
  setContactPhone: (val: string) => void;
  whatsappNumber: string;
  setWhatsappNumber: (val: string) => void;
  storeAddress: string;
  setStoreAddress: (val: string) => void;
}

export default function ContactInfoSection({ open, onToggle, supportEmail, setSupportEmail, contactPhone, setContactPhone, whatsappNumber, setWhatsappNumber, storeAddress, setStoreAddress }: ContactInfoSectionProps) {
  return (
    <SettingsSection
      n={14}
      tag="Concierge Desk"
      title="Contact Information & Physical Address"
      tagClass="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block"
      open={open}
      onToggle={onToggle}
    >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                    Store Support Email
                  </label>
                  <input 
                    type="email" 
                    required 
                    value={supportEmail} 
                    onChange={(e) => setSupportEmail(e.target.value)} 
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]" 
                  />
                </div>

                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                    Store Official Phone
                  </label>
                  <input 
                    type="text" 
                    required 
                    value={contactPhone} 
                    onChange={(e) => setContactPhone(e.target.value)} 
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-mono" 
                  />
                </div>

                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-green-600 font-bold mb-2">
                    WhatsApp Number
                  </label>
                  <input 
                    type="text" 
                    value={whatsappNumber || ""} 
                    onChange={(e) => setWhatsappNumber(e.target.value)} 
                    placeholder="e.g. +880 1700-000000" 
                    className="w-full bg-[var(--bg)] border border-green-500/40 focus:border-green-500 rounded-xl px-4 py-3 text-xs text-[var(--text)] focus:outline-none font-mono font-bold" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                  Atelier Physical Address
                </label>
                <input 
                  type="text" 
                  required 
                  value={storeAddress} 
                  onChange={(e) => setStoreAddress(e.target.value)} 
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]" 
                />
              </div>
    </SettingsSection>
  );
}
