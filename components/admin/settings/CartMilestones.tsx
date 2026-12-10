// components/admin/settings/CartMilestones.tsx
// Settings accordion block 7: Free Shipping & Cart Milestone Rewards.
"use client";

import React from "react";
import { Truck } from "lucide-react";
import type { Product } from "@/types/ecommerce";
import SettingsSection from "./SettingsSection";

interface CartMilestonesSectionProps {
  open: boolean;
  onToggle: () => void;
  pbTier1: number;
  setPbTier1: (val: number) => void;
  pbTier2: number;
  setPbTier2: (val: number) => void;
  pbTier2Discount: number;
  setPbTier2Discount: (val: number) => void;
  pbTier3: number;
  setPbTier3: (val: number) => void;
  pbGiftProductId: string;
  setPbGiftProductId: (val: string) => void;
  products: Product[];
  currencySymbol: string;
}

export default function CartMilestonesSection({ open, onToggle, pbTier1, setPbTier1, pbTier2, setPbTier2, pbTier2Discount, setPbTier2Discount, pbTier3, setPbTier3, pbGiftProductId, setPbGiftProductId, products, currencySymbol }: CartMilestonesSectionProps) {
  return (
    <SettingsSection
      n={7}
      tag="Cart Drawer Gamification"
      title="Free Shipping & Cart Milestone Rewards"
      tagClass="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block"
      open={open}
      onToggle={onToggle}
    >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-3.5 bg-[var(--bg)] border border-[var(--border)] rounded-xl space-y-2">
                  <span className="text-[8.5px] uppercase tracking-wider font-extrabold text-[var(--gold)] block flex items-center gap-1">
                    <Truck size={12} /> Tier 1: Free Shipping
                  </span>
                  <div>
                    <label className="block text-[7.5px] uppercase font-bold text-[var(--muted)] mb-1">
                      Minimum Amount ({currencySymbol})
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={pbTier1}
                      onChange={(e) => setPbTier1(Number(e.target.value))}
                      className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text)] font-mono font-bold focus:outline-none focus:border-[var(--gold)]"
                    />
                  </div>
                </div>

                <div className="p-3.5 bg-[var(--bg)] border border-[var(--border)] rounded-xl space-y-2">
                  <span className="text-[8.5px] uppercase tracking-wider font-extrabold text-green-600 block">
                    Tier 2: Milestone Discount
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[7.5px] uppercase font-bold text-[var(--muted)] mb-1">
                        Target ({currencySymbol})
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={pbTier2}
                        onChange={(e) => setPbTier2(Number(e.target.value))}
                        className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text)] font-mono font-bold focus:outline-none focus:border-[var(--gold)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[7.5px] uppercase font-bold text-[var(--muted)] mb-1">
                        Discount (%)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={90}
                        value={pbTier2Discount}
                        onChange={(e) => setPbTier2Discount(Number(e.target.value))}
                        className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text)] font-mono font-bold focus:outline-none focus:border-[var(--gold)]"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-3.5 bg-[var(--bg)] border border-[var(--border)] rounded-xl space-y-2">
                  <span className="text-[8.5px] uppercase tracking-wider font-extrabold text-amber-500 block">
                    Tier 3: Free Gift Unlock
                  </span>
                  <div className="space-y-1.5">
                    <div>
                      <label className="block text-[7.5px] uppercase font-bold text-[var(--muted)] mb-0.5">
                        Target Amount ({currencySymbol})
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={pbTier3}
                        onChange={(e) => setPbTier3(Number(e.target.value))}
                        className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text)] font-mono font-bold focus:outline-none focus:border-[var(--gold)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[7.5px] uppercase font-bold text-[var(--muted)] mb-0.5">
                        Select Gift Product
                      </label>
                      <select
                        value={pbGiftProductId || ""}
                        onChange={(e) => setPbGiftProductId(e.target.value)}
                        className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-[10px] font-bold text-[var(--text)] focus:outline-none cursor-pointer"
                      >
                        <option value="">No Free Gift Product</option>
                        {products?.map((p: Product) => (
                          <option key={p.id} value={String(p.id)}>
                            {p.title} ({currencySymbol}{p.price})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
    </SettingsSection>
  );
}
