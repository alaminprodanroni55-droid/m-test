// components/admin/translations/StoreTrustBadgesTranslationEditor.tsx
// Universal store trust-badges translation editor (label + description).

"use client";

import React, { useMemo } from "react";
import type { FC } from "react";
import type { TrustBadgeBase } from "./editorTypes";

interface StoreTrustBadgesTranslationEditorProps {
  baseBadges: Array<TrustBadgeBase & Record<string, unknown>>;
  value: string;
  dir: string;
  onChange: (next: string) => void;
}

export const StoreTrustBadgesTranslationEditor: FC<StoreTrustBadgesTranslationEditorProps> = ({ baseBadges, value, dir, onChange }) => {
  const badges = useMemo<Array<TrustBadgeBase & Record<string, unknown>>>(() => {
    if (value) {
      try {
        const parsed = JSON.parse(value) as unknown;
        if (Array.isArray(parsed)) return parsed as Array<TrustBadgeBase & Record<string, unknown>>;
      } catch {}
    }
    return baseBadges.map((badge) => ({ ...badge }));
  }, [value, baseBadges]);

  const updateBadge = (idx: number, prop: "label" | "description", text: string) => {
    const next = badges.map((badge, i) => (i === idx ? { ...badge, [prop]: text } : badge));
    onChange(JSON.stringify(next));
  };

  const commonTextareaClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--gold)] outline-none";

  return (
    <div className="space-y-2.5">
      {badges.map((badge, i) => (
        <div key={i} className="border border-[var(--border)]/60 rounded-lg p-3 bg-[var(--bg)]/60 space-y-2">
          <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold block">
            Badge {i + 1}
          </span>
          <input
            dir={dir}
            type="text"
            value={badge.label || ""}
            placeholder={baseBadges[i]?.label || "Title"}
            onChange={(e) => updateBadge(i, "label", e.target.value)}
            className={commonTextareaClass}
          />
          <input
            dir={dir}
            type="text"
            value={badge.description || ""}
            placeholder={baseBadges[i]?.description || "Description"}
            onChange={(e) => updateBadge(i, "description", e.target.value)}
            className={commonTextareaClass}
          />
        </div>
      ))}
    </div>
  );
};

// Per-list editor for product-specific trust badges. Badge order, icons, and
// count mirror the base product; only the displayed label and description are
// translated. Persisted as a serialized [{ label, description }] array.
