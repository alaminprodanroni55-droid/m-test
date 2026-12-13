// components/admin/product-form/VariantsSection.tsx
"use client";

import React from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import { newRowId } from "@/lib/form-ids";
import type { FormVariant } from "@/types/admin";
import VariantCard from "./VariantCard";

// Section 2a: the variant list container with add/remove behaviour.
export default function VariantsSection() {
  const form = useProductFormStore();

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold">
          Product Variants ({form.variants.length}) — Multi-Image Enabled
        </label>
        <button
          type="button"
          onClick={() =>
            form.setVariants((prev) => [
              ...prev,
              { id: newRowId("var"), color: "", image: "", images: [], price: "", oldPrice: undefined, stock: "" },
            ])
          }
          className="text-[8px] uppercase tracking-wider text-[var(--gold)] border border-[var(--gold)]/30 px-2 py-0.5 rounded hover:bg-[var(--gold)]/10 cursor-pointer"
        >
          + Add Variant
        </button>
      </div>

      <div className="flex flex-col gap-3 max-h-60 overflow-y-auto pr-1 no-scrollbar">
        {form.variants.map((v: FormVariant, index: number) => (
          <VariantCard key={v.id ?? `variant-${index}`} variant={v} index={index} />
        ))}
      </div>
    </div>
  );
}
