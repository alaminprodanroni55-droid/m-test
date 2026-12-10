// components/admin/settings/Branding.tsx
// Settings accordion block 1: Store Brand Name, Dual Logos & PWA Icon.
"use client";

import React from "react";
import { Upload } from "lucide-react";
import SettingsSection from "./SettingsSection";

interface BrandingSectionProps {
  open: boolean;
  onToggle: () => void;
  storeName: string;
  setStoreName: (val: string) => void;
  storeLogoUrl: string;
  setStoreLogoUrl: (val: string) => void;
  handleLogoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isUploadingLogo: boolean;
  storeLogoDarkUrl: string;
  setStoreLogoDarkUrl: (val: string) => void;
  handleDarkLogoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isUploadingDarkLogo: boolean;
  pwaIconUrl: string;
  setPwaIconUrl: (val: string) => void;
  isUploadingPwaIcon: boolean;
  handlePwaIconUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export default function BrandingSection({ open, onToggle, storeName, setStoreName, storeLogoUrl, setStoreLogoUrl, handleLogoUpload, isUploadingLogo, storeLogoDarkUrl, setStoreLogoDarkUrl, handleDarkLogoUpload, isUploadingDarkLogo, pwaIconUrl, setPwaIconUrl, isUploadingPwaIcon, handlePwaIconUpload }: BrandingSectionProps) {
  return (
    <SettingsSection
      n={1}
      tag="Branding Assets"
      title="Store Brand Name, Dual Logos & PWA Icon"
      tagClass="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block"
      open={open}
      onToggle={onToggle}
    >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                    Store Brand Name
                  </label>
                  <input 
                    type="text" 
                    required 
                    value={storeName} 
                    onChange={(e) => setStoreName(e.target.value)} 
                    placeholder="e.g. Maison" 
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-semibold" 
                  />
                </div>

                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                    1st Logo (Light Mode / Dark Text)
                  </label>
                  <div className="flex gap-1.5 items-center">
                    <input 
                      type="url" 
                      value={storeLogoUrl} 
                      onChange={(e) => setStoreLogoUrl(e.target.value)} 
                      placeholder="https://.../light-logo.png" 
                      className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] min-w-0" 
                    />
                    <label className="px-2.5 py-3 border border-[var(--gold)]/30 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--text)] hover:bg-[var(--gold)]/5 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--bg)] flex items-center gap-1">
                      <Upload size={10} />
                      {isUploadingLogo ? "..." : "Upload"}
                      <input type="file" accept="image/*" disabled={isUploadingLogo} onChange={handleLogoUpload} className="hidden" />
                    </label>
                  </div>
                  {storeLogoUrl && (
                    <div className="mt-2 relative h-8 w-28 border border-[var(--border)] rounded-lg p-1 bg-white shadow-inner">
                      <img loading="lazy" decoding="async" src={storeLogoUrl} alt="1st Logo Preview" className="h-full w-full object-contain" />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-2">
                    2nd Logo (Dark Mode / White Text)
                  </label>
                  <div className="flex gap-1.5 items-center">
                    <input 
                      type="url" 
                      value={storeLogoDarkUrl} 
                      onChange={(e) => setStoreLogoDarkUrl(e.target.value)} 
                      placeholder="https://.../dark-logo.png" 
                      className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] min-w-0" 
                    />
                    <label className="px-2.5 py-3 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--bg)] flex items-center gap-1">
                      <Upload size={10} />
                      {isUploadingDarkLogo ? "..." : "Upload"}
                      <input type="file" accept="image/*" disabled={isUploadingDarkLogo} onChange={handleDarkLogoUpload} className="hidden" />
                    </label>
                  </div>
                  {storeLogoDarkUrl && (
                    <div className="mt-2 relative h-8 w-28 border border-[var(--border)] rounded-lg p-1 bg-black shadow-inner">
                      <img loading="lazy" decoding="async" src={storeLogoDarkUrl} alt="2nd Logo Preview" className="h-full w-full object-contain" />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-2">
                    PWA Mobile App Icon (Square PNG)
                  </label>
                  <div className="flex gap-1.5 items-center">
                    <input 
                      type="url" 
                      value={pwaIconUrl || ""} 
                      onChange={(e) => setPwaIconUrl(e.target.value)} 
                      placeholder="https://.../pwa-icon.png" 
                      className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] min-w-0 font-mono" 
                    />
                    <label className="px-2.5 py-3 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--bg)] flex items-center gap-1">
                      <Upload size={10} />
                      {isUploadingPwaIcon ? "..." : "Upload"}
                      <input 
                        type="file" 
                        accept="image/png,image/jpeg,image/webp" 
                        disabled={isUploadingPwaIcon} 
                        onChange={handlePwaIconUpload} 
                        className="hidden" 
                      />
                    </label>
                  </div>
                </div>
              </div>
    </SettingsSection>
  );
}
