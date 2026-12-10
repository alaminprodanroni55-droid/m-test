// components/admin/settings/Wallet.tsx
// Settings accordion block 3: Wallet, Welcome Bonus & Cashback Rules.
"use client";

import React from "react";
import SettingsSection from "./SettingsSection";

interface WalletSectionProps {
  open: boolean;
  onToggle: () => void;
  walletEnabled: boolean;
  setWalletEnabled: (val: boolean) => void;
  showWalletBanners: boolean;
  setShowWalletBanners: (val: boolean) => void;
  cashbackPercent: number;
  setCashbackPercent: (val: number) => void;
  welcomeBonusAmount: number;
  setWelcomeBonusAmount: (val: number) => void;
  currencySymbol: string;
}

export default function WalletSection({ open, onToggle, walletEnabled, setWalletEnabled, showWalletBanners, setShowWalletBanners, cashbackPercent, setCashbackPercent, welcomeBonusAmount, setWelcomeBonusAmount, currencySymbol }: WalletSectionProps) {
  return (
    <SettingsSection
      n={3}
      tag="Loyalty & Retention"
      title="Wallet, Welcome Bonus & Cashback Rules"
      tagClass="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block"
      open={open}
      onToggle={onToggle}
    >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border)]/40 pb-3">
                <span className="text-xs font-semibold text-[var(--text)]">
                  Activate or deactivate store wallet ledger system globally:
                </span>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold uppercase text-[var(--gold)]">
                  <input
                    type="checkbox"
                    checked={walletEnabled}
                    onChange={(e) => setWalletEnabled(e.target.checked)}
                    className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
                  />
                  {walletEnabled ? "Wallet Active" : "Wallet Disabled"}
                </label>
              </div>

              {walletEnabled && (
                <div className="space-y-4 animate-fadein">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                        Welcome Registration Gift Bonus ({currencySymbol})
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={welcomeBonusAmount}
                        onChange={(e) => setWelcomeBonusAmount(Number(e.target.value))}
                        placeholder="e.g. 25"
                        className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] font-mono font-bold focus:outline-none focus:border-[var(--gold)]"
                      />
                      <span className="text-[7.5px] text-[var(--muted)] block mt-1">
                        Automatically credited to newly registered patron wallets.
                      </span>
                    </div>

                    <div>
                      <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                        Order Delivery Cashback Rate (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={cashbackPercent}
                        onChange={(e) => setCashbackPercent(Number(e.target.value))}
                        placeholder="e.g. 5"
                        className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] font-mono font-bold focus:outline-none focus:border-[var(--gold)]"
                      />
                      <span className="text-[7.5px] text-[var(--muted)] block mt-1">
                        Credited automatically when an order is updated to &quot;Delivered&quot;.
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--border)]/30 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-[var(--text)] block">
                        Promotional Reward Banners
                      </span>
                      <span className="text-[8px] text-[var(--muted)]">
                        Display welcome gift &amp; cashback announcement cards inside patron dashboard.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={showWalletBanners}
                      onChange={(e) => setShowWalletBanners(e.target.checked)}
                      className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
                    />
                  </div>
                </div>
              )}
    </SettingsSection>
  );
}
