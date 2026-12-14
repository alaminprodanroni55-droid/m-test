// components/admin/settings/Gateways.tsx
// Settings accordion block 5: Store Payment Methods Visibility Controller.
"use client";

import React from "react";
import SettingsSection from "./SettingsSection";

interface PaymentGatewaysSectionProps {
  open: boolean;
  onToggle: () => void;
  enableOnlinePayment: boolean;
  setEnableOnlinePayment: (val: boolean) => void;
  onlinePaymentTitle: string;
  setOnlinePaymentTitle: (val: string) => void;
  onlinePaymentMethodsText: string;
  setOnlinePaymentMethodsText: (val: string) => void;
  enableMfs: boolean;
  setEnableMfs: (val: boolean) => void;
  enableBankWire: boolean;
  setEnableBankWire: (val: boolean) => void;
  enableCod: boolean;
  setEnableCod: (val: boolean) => void;
  bnplEmiBanksText: string;
  setBnplEmiBanksText: (val: string) => void;
  translationsSlot?: React.ReactNode;
}

export default function PaymentGatewaysSection({ open, onToggle, enableOnlinePayment, setEnableOnlinePayment, onlinePaymentTitle, setOnlinePaymentTitle, onlinePaymentMethodsText, setOnlinePaymentMethodsText, enableMfs, setEnableMfs, enableBankWire, setEnableBankWire, enableCod, setEnableCod, bnplEmiBanksText, setBnplEmiBanksText, translationsSlot }: PaymentGatewaysSectionProps) {
  return (
    <SettingsSection
      n={5}
      tag="Checkout Channels"
      title="Store Payment Methods Visibility Controller"
      tagClass="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block"
      open={open}
      onToggle={onToggle}
    >
              {translationsSlot}

              {/* Unified Online / Stripe Payment Configuration */}
              <div className="p-4 bg-[var(--bg)] border border-[var(--border)] rounded-xl space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-xs font-bold text-[var(--text)] block">
                      Stripe / Online Payment Gateway
                    </span>
                    <span className="text-[9px] text-[var(--muted)]">
                      Unified checkout button for Cards, Apple Pay, and digital wallets.
                    </span>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold uppercase text-[var(--gold)]">
                    <input
                      type="checkbox"
                      checked={enableOnlinePayment}
                      onChange={(e) => setEnableOnlinePayment(e.target.checked)}
                      className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
                    />
                    {enableOnlinePayment ? "Enabled" : "Disabled"}
                  </label>
                </div>

                {enableOnlinePayment && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]/30 animate-fadein">
                    <div>
                      <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                        Button Label
                      </label>
                      <input
                        type="text"
                        value={onlinePaymentTitle}
                        onChange={(e) => setOnlinePaymentTitle(e.target.value)}
                        placeholder="Card & Online Payment"
                        className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                      />
                    </div>

                    <div>
                      <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                        Supported Channels Description
                      </label>
                      <input
                        type="text"
                        value={onlinePaymentMethodsText}
                        onChange={(e) => setOnlinePaymentMethodsText(e.target.value)}
                        placeholder="Visa, Mastercard, Amex, PayPal, Apple Pay"
                        className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Offline and Local Payment Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-[var(--bg)] border border-[var(--border)] rounded-xl flex justify-between items-center">
                  <div>
                    <span className="text-xs font-bold text-[var(--text)] block">Mobile Banking (MFS)</span>
                    <span className="text-[8px] text-[var(--muted)]">bKash, Nagad, etc.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableMfs}
                    onChange={(e) => setEnableMfs(e.target.checked)}
                    className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
                  />
                </div>

                <div className="p-3 bg-[var(--bg)] border border-[var(--border)] rounded-xl flex justify-between items-center">
                  <div>
                    <span className="text-xs font-bold text-[var(--text)] block">Bank Wire Deposit</span>
                    <span className="text-[8px] text-[var(--muted)]">Direct bank transfer</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableBankWire}
                    onChange={(e) => setEnableBankWire(e.target.checked)}
                    className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
                  />
                </div>

                <div className="p-3 bg-[var(--bg)] border border-[var(--border)] rounded-xl flex justify-between items-center">
                  <div>
                    <span className="text-xs font-bold text-[var(--text)] block">Cash on Delivery</span>
                    <span className="text-[8px] text-[var(--muted)]">Pay on arrival</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableCod}
                    onChange={(e) => setEnableCod(e.target.checked)}
                    className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
                  />
                </div>
              </div>

              {/* BNPL bank-card EMI issuer list shown at checkout */}
              <div className="p-4 bg-[var(--bg)] border border-[var(--border)] rounded-xl space-y-2">
                <div>
                  <span className="text-xs font-bold text-[var(--text)] block">
                    BNPL / EMI Card Issuer Banks
                  </span>
                  <span className="text-[9px] text-[var(--muted)]">
                    Banks offered in the checkout &quot;Bank Card EMI&quot; selector. One name per line (max 20).
                  </span>
                </div>
                <textarea
                  value={bnplEmiBanksText}
                  onChange={(e) => setBnplEmiBanksText(e.target.value)}
                  rows={6}
                  placeholder={"Maison Reserve Private Card\nApex Trust Commercial Bank"}
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] font-mono focus:outline-none focus:border-[var(--gold)] resize-y"
                />
              </div>
    </SettingsSection>
  );
}
