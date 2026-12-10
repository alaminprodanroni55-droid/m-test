// components/admin/product-form/FormSection.tsx
// Numbered section shell shared by every block of the product form modal.
// Renders the gold uppercase header row inside a bordered card wrapper.

import React from "react";

interface FormSectionProps {
  n: number;
  title: string;
  gap?: "3" | "4";
  first?: boolean;
  children: React.ReactNode;
}

export default function FormSection({ n, title, gap = "4", first = false, children }: FormSectionProps) {
  return (
    <div
      className={`${gap === "4" ? "space-y-4" : "space-y-3"} ${first ? "" : "border-t border-[var(--border)]/60 pt-4"}`}
    >
      <span className="text-[9px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block border-b border-[var(--border)]/40 pb-1">
        {n}. {title}
      </span>
      {children}
    </div>
  );
}
