// components/admin/product-form/OutletServicesSection.tsx
"use client";

import React from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import type { StoreOutlet } from "@/types/ecommerce";

interface OutletServicesSectionProps {
  outletsList: StoreOutlet[];
}

// Section 9a: private services flag with flagship outlet stock allocation.
export default function OutletServicesSection({ outletsList }: OutletServicesSectionProps) {
  const form = useProductFormStore();

  return (
            <div className="p-3 bg-[var(--bg)]/30 rounded-xl border border-[var(--border)]/40 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer text-[10px] text-[var(--gold)] font-bold uppercase">
                <input
                  type="checkbox"
                  checked={form.privateServicesEnabled}
                  onChange={(e) => form.setField("privateServicesEnabled", e.target.checked)}
                  className="accent-[var(--gold)] w-3.5 h-3.5 cursor-pointer"
                />
                Enable Private Services &amp; Flagship Outlet Stock Allocation
              </label>

              {form.privateServicesEnabled && (
                <div className="p-3 bg-[var(--card-bg)] rounded-xl border border-[var(--border)]/40 space-y-2 animate-fadein mt-2">
                  <span className="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block">
                    Flagship Outlet Stock Allocation
                  </span>
                  {outletsList.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {outletsList.map((outlet: StoreOutlet) => (
                        <div key={outlet.id} className="flex items-center justify-between p-1.5 bg-[var(--bg)] border border-[var(--border)]/60 rounded-lg">
                          <span className="text-[8px] font-bold text-[var(--text)] truncate">{outlet.name}</span>
                          <input
                            type="number"
                            min={0}
                            value={form.productOutletStock[outlet.id] !== undefined ? form.productOutletStock[outlet.id] : 0}
                            onChange={(e) => {
                              const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                              form.setProductOutletStock((prev) => ({ ...prev, [outlet.id]: val }));
                            }}
                            className="w-12 bg-[var(--card-bg)] border border-[var(--border)] rounded px-1 text-center font-mono font-bold text-xs text-[var(--gold)] focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[8px] text-[var(--muted)] uppercase block">No outlets configured.</span>
                  )}
                </div>
              )}
            </div>

  );
}
