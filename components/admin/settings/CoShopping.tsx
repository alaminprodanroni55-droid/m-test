// components/admin/settings/CoShopping.tsx
// Settings accordion block 15: Co-Shopping Lounge global toggle. Controls
// whether the live co-shopping band appears on the product detail page.
"use client";

import React from "react";
import SettingsSection from "./SettingsSection";

interface CoShoppingSectionProps {
  open: boolean;
  onToggle: () => void;
  coShoppingEnabled: boolean;
  setCoShoppingEnabled: (val: boolean) => void;
}

export default function CoShoppingSection({ open, onToggle, coShoppingEnabled, setCoShoppingEnabled }: CoShoppingSectionProps) {
  return (
    <SettingsSection
      n={15}
      tag="Product Page Modules"
      title="Co-Shopping Lounge"
      tagClass="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block"
      open={open}
      onToggle={onToggle}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="text-xs font-semibold text-[var(--text)] block">
            Co-Shopping Lounge on product pages
          </span>
          <span className="text-[8px] text-[var(--muted)] block mt-1">
            Live shared-bag &amp; AI stylist lounge below the product gallery. Disable to remove the
            section from every product page without leaving empty space.
          </span>
        </div>
        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold uppercase text-[var(--gold)] shrink-0">
          <input
            type="checkbox"
            checked={coShoppingEnabled}
            onChange={(e) => setCoShoppingEnabled(e.target.checked)}
            className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
          />
          {coShoppingEnabled ? "Lounge Active" : "Lounge Disabled"}
        </label>
      </div>
    </SettingsSection>
  );
}
