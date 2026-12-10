// components/admin/settings/Delivery.tsx
// Settings accordion block 8: Delivery Cutoff & Estimated Arrival Days.
"use client";

import React from "react";
import SettingsSection from "./SettingsSection";

interface DeliverySectionProps {
  open: boolean;
  onToggle: () => void;
  deliveryCutoffHour: number;
  setDeliveryCutoffHour: (val: number) => void;
  deliveryStartDays: number;
  setDeliveryStartDays: (val: number) => void;
  deliveryEndDays: number;
  setDeliveryEndDays: (val: number) => void;
}

export default function DeliverySection({ open, onToggle, deliveryCutoffHour, setDeliveryCutoffHour, deliveryStartDays, setDeliveryStartDays, deliveryEndDays, setDeliveryEndDays }: DeliverySectionProps) {
  return (
    <SettingsSection
      n={8}
      tag="Logistics Timer"
      title="Delivery Cutoff & Estimated Arrival Days"
      tagClass="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block"
      open={open}
      onToggle={onToggle}
    >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                    Daily Order Cutoff Hour (24h format)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={23}
                    value={deliveryCutoffHour}
                    onChange={(e) => setDeliveryCutoffHour(Number(e.target.value))}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-mono font-bold focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>

                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                    Delivery Start (Min Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={deliveryStartDays}
                    onChange={(e) => setDeliveryStartDays(Number(e.target.value))}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-mono font-bold focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>

                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                    Delivery End (Max Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={deliveryEndDays}
                    onChange={(e) => setDeliveryEndDays(Number(e.target.value))}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-mono font-bold focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
              </div>
    </SettingsSection>
  );
}
