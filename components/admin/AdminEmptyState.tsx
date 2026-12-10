// components/admin/AdminEmptyState.tsx
//
// Friendly empty state used across admin dashboard tabs. Shows an icon in a
// gold-accented circle with a title, a short description and an optional
// call-to-action button so empty lists never look like a broken UI.

"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";

interface AdminEmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  hint?: string;
}

export default function AdminEmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  hint,
}: AdminEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <div className="w-16 h-16 rounded-full bg-[var(--gold)]/10 border border-[var(--gold)]/25 flex items-center justify-center mb-4">
        <Icon size={26} className="text-[var(--gold)]" strokeWidth={1.5} />
      </div>

      <h4 className="font-serif text-base text-[var(--text)] font-medium tracking-wide">
        {title}
      </h4>

      <p className="mt-2 text-xs text-[var(--muted)] font-light max-w-sm leading-relaxed">
        {description}
      </p>

      {hint && (
        <p className="mt-1 text-[10px] text-[var(--muted)]/70 font-light italic">
          {hint}
        </p>
      )}

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-5 py-2 bg-[var(--gold)] text-black text-[10px] uppercase tracking-widest font-bold rounded-lg hover:opacity-85 transition-opacity cursor-pointer active:scale-95 shadow-sm"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
