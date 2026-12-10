// components/admin/settings/SocialToast.tsx
// Settings accordion block 9: Live Purchase Popup Toast Engine.
"use client";

import React from "react";
import SettingsSection from "./SettingsSection";

interface SocialToastSectionProps {
  open: boolean;
  onToggle: () => void;
  enableSocialToast: boolean;
  setEnableSocialToast: (val: boolean) => void;
  socialToastMode: "real" | "demo";
  setSocialToastMode: (val: "real" | "demo") => void;
  socialToastInterval: number;
  setSocialToastInterval: (val: number) => void;
  socialToastNames: string;
  setSocialToastNames: (val: string) => void;
  socialToastCities: string;
  setSocialToastCities: (val: string) => void;
}

export default function SocialToastSection({ open, onToggle, enableSocialToast, setEnableSocialToast, socialToastMode, setSocialToastMode, socialToastInterval, setSocialToastInterval, socialToastNames, setSocialToastNames, socialToastCities, setSocialToastCities }: SocialToastSectionProps) {
  return (
    <SettingsSection
      n={9}
      tag="Social Proof"
      title="Live Purchase Popup Toast Engine"
      tagClass="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block"
      open={open}
      onToggle={onToggle}
    >
              <div className="flex justify-between items-center pb-2 border-b border-[var(--border)]/30">
                <span className="text-xs text-[var(--muted)]">Activate real-time live purchase popups:</span>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold uppercase text-[var(--gold)]">
                  <input
                    type="checkbox"
                    checked={enableSocialToast}
                    onChange={(e) => setEnableSocialToast(e.target.checked)}
                    className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
                  />
                  {enableSocialToast ? "Active" : "Disabled"}
                </label>
              </div>

              {enableSocialToast && (
                <div className="space-y-4 animate-fadein">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1.5">
                        Data Mode
                      </label>
                      <select
                        value={socialToastMode}
                        onChange={(e) => setSocialToastMode(e.target.value as "real" | "demo")}
                        className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                      >
                        <option value="real">Real Database Orders Mode</option>
                        <option value="demo">Demo Mode (Saves Bandwidth)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1.5">
                        Display Interval (Seconds)
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={120}
                        value={socialToastInterval}
                        onChange={(e) => setSocialToastInterval(Number(e.target.value))}
                        className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border)]/40">
                    <div>
                      <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                        Demo Buyer Names (Comma-separated)
                      </label>
                      <input
                        type="text"
                        value={socialToastNames}
                        onChange={(e) => setSocialToastNames(e.target.value)}
                        className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                        Demo Buyer Cities (Comma-separated)
                      </label>
                      <input
                        type="text"
                        value={socialToastCities}
                        onChange={(e) => setSocialToastCities(e.target.value)}
                        className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
    </SettingsSection>
  );
}
