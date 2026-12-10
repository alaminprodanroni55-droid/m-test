// components/admin/product-form/BnplSection.tsx
"use client";

import React from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";

// Section 9b: product-specific BNPL rules (Klarna / Afterpay / bank EMI).
export default function BnplSection() {
  const form = useProductFormStore();

  return (
            <div className="p-4 bg-[var(--bg)]/50 rounded-2xl border border-[var(--gold)]/40 space-y-3.5">
              <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-2">
                <label className="flex items-center gap-2 cursor-pointer text-[10.5px] text-[var(--gold)] font-bold uppercase select-none">
                  <input
                    type="checkbox"
                    checked={form.bnplEnabled}
                    onChange={(e) => form.setField("bnplEnabled", e.target.checked)}
                    className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
                  />
                  Enable Flexible Split Payments / EMI for this Product
                </label>
                <span className="text-[8px] font-mono text-[var(--muted)] font-bold uppercase">
                  Product Specific Rules
                </span>
              </div>

              {form.bnplEnabled && (
                <div className="space-y-4 animate-fadein text-left">
                  {/* Klarna Configuration */}
                  <div className="p-3 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="flex items-center gap-2 cursor-pointer text-[9.5px] font-bold uppercase text-[var(--text)] select-none">
                        <input
                          type="checkbox"
                          checked={form.enableKlarna}
                          onChange={(e) => form.setField("enableKlarna", e.target.checked)}
                          className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
                        />
                        <span>Klarna (Bi-Weekly Split)</span>
                      </label>
                      <span className={`text-[7.5px] uppercase font-bold px-2 py-0.5 rounded ${
                        form.enableKlarna ? "bg-green-500/10 text-green-600 border border-green-500/20" : "bg-red-500/10 text-red-500"
                      }`}>
                        {form.enableKlarna ? "Active" : "Disabled"}
                      </span>
                    </div>

                    {form.enableKlarna && (
                      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[var(--border)]/30 animate-fadein">
                        <div>
                          <label className="block text-[7px] uppercase font-bold text-[var(--muted)] mb-0.5">Bi-Weekly Payments Count</label>
                          <select
                            value={form.klarnaInstallments || 4}
                            onChange={(e) => form.setField("klarnaInstallments", Number(e.target.value))}
                            className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] font-mono font-bold text-[var(--gold)] cursor-pointer focus:outline-none"
                          >
                            <option value={2}>2 Payments (1st Today, 2nd in 14 days)</option>
                            <option value={3}>3 Payments (Every 2 weeks)</option>
                            <option value={4}>4 Payments (Standard Pay-in-4)</option>
                          </select>
                        </div>
                        <div className="flex flex-col justify-center text-[8px] text-[var(--muted)]">
                          <span>Generates automated bi-weekly timeline on product page.</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Afterpay Configuration */}
                  <div className="p-3 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="flex items-center gap-2 cursor-pointer text-[9.5px] font-bold uppercase text-[var(--text)] select-none">
                        <input
                          type="checkbox"
                          checked={form.enableAfterpay}
                          onChange={(e) => form.setField("enableAfterpay", e.target.checked)}
                          className="accent-[var(--gold)] w-3.5 h-3.5 cursor-pointer"
                        />
                        <span>Afterpay (Monthly Split)</span>
                      </label>
                      <span className={`text-[7.5px] uppercase font-bold px-2 py-0.5 rounded ${
                        form.enableAfterpay ? "bg-green-500/10 text-green-600 border border-green-500/20" : "bg-red-500/10 text-red-500"
                      }`}>
                        {form.enableAfterpay ? "Active" : "Disabled"}
                      </span>
                    </div>

                    {form.enableAfterpay && (
                      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[var(--border)]/30 animate-fadein">
                        <div>
                          <label className="block text-[7px] uppercase font-bold text-[var(--muted)] mb-0.5">Monthly Installments Count</label>
                          <select
                            value={form.afterpayInstallments || 3}
                            onChange={(e) => form.setField("afterpayInstallments", Number(e.target.value))}
                            className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] font-mono font-bold text-[var(--gold)] cursor-pointer focus:outline-none"
                          >
                            <option value={2}>2 Months (Month 1 &amp; Month 2)</option>
                            <option value={3}>3 Months (Pay in 3)</option>
                            <option value={4}>4 Months (Pay in 4)</option>
                          </select>
                        </div>
                        <div className="flex flex-col justify-center text-[8px] text-[var(--muted)]">
                          <span>Splits payable into monthly equal installments.</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bank Credit Card & Cardless EMI */}
                  <div className="p-3 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="flex items-center gap-2 cursor-pointer text-[9.5px] font-bold uppercase text-[var(--text)] select-none">
                        <input
                          type="checkbox"
                          checked={form.enableEmi}
                          onChange={(e) => form.setField("enableEmi", e.target.checked)}
                          className="accent-[var(--gold)] w-3.5 h-3.5 cursor-pointer"
                        />
                        <span>Bank Credit Card &amp; Cardless EMI</span>
                      </label>
                      <span className={`text-[7.5px] uppercase font-bold px-2 py-0.5 rounded ${
                        form.enableEmi ? "bg-blue-500/10 text-blue-600 border border-blue-500/20" : "bg-red-500/10 text-red-500"
                      }`}>
                        {form.enableEmi ? "Active" : "Disabled"}
                      </span>
                    </div>

                    {form.enableEmi && (
                      <div className="space-y-2 pt-1 border-t border-[var(--border)]/30 animate-fadein">
                        <label className="block text-[7.5px] uppercase font-bold text-[var(--muted)]">
                          Allowed EMI Tenures (Tap to select/unselect months for this product):
                        </label>
                        
                        <div className="flex gap-2 flex-wrap">
                          {[3, 6, 12, 18, 24].map((months) => {
                            const currentTenures = form.emiTenures || [3, 6, 12, 24];
                            const isChecked = currentTenures.includes(months);

                            return (
                              <button
                                key={months}
                                type="button"
                                onClick={() => {
                                  const updated = isChecked
                                    ? currentTenures.filter((m) => m !== months)
                                    : [...currentTenures, months];
                                  form.setField("emiTenures", updated.length > 0 ? updated : [6]);
                                }}
                                className={`px-3 py-1.5 rounded-xl text-[8.5px] font-bold font-mono uppercase border transition-all cursor-pointer shadow-sm active:scale-95 ${
                                  isChecked
                                    ? "bg-[var(--gold)] text-black border-[var(--gold)] font-black"
                                    : "bg-[var(--bg)] text-[var(--muted)] border-[var(--border)] hover:border-gray-400"
                                }`}
                              >
                                {months} Months {months <= 6 ? "(0% Int)" : ""} {isChecked ? "✓" : "+"}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

  );
}
