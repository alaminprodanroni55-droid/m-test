// components/admin/product-form/TranslationButton.tsx
"use client";

import React from "react";
import { Languages } from "lucide-react";
import { useProductFormStore } from "@/stores/useProductFormStore";

// Small inline launcher rendered next to every translatable field. Opens the
// Content Translations panel scrolled to (and focused on) this field.
export default function TranslationButton({ field, label }: { field: string; label?: string }) {
  const openTranslationsPanel = useProductFormStore((s) => s.openTranslationsPanel);

  return (
    <button
      type="button"
      title={label || "Add Translations"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openTranslationsPanel(field);
      }}
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[var(--gold)]/40 hover:border-[var(--gold)] hover:bg-[var(--gold)]/10 text-[7px] font-bold uppercase tracking-wider text-[var(--gold)] cursor-pointer transition-all shrink-0"
    >
      <Languages size={9} />
      TR
    </button>
  );
}
