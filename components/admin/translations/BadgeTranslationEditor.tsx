// components/admin/translations/BadgeTranslationEditor.tsx
// Product-specific trust-badges translation editor (label + description rows).

"use client";

import React, { useMemo } from "react";
import type { FC } from "react";
import type { TrustBadgeBase } from "./editorTypes";

interface BadgeTranslationEditorProps {
  baseBadges: Array<TrustBadgeBase>;
  value: string;
  dir: string;
  onChange: (next: string) => void;
}

export const BadgeTranslationEditor: FC<BadgeTranslationEditorProps> = ({ baseBadges, value, dir, onChange }) => {
  const badges = useMemo<Array<{ label: string; description: string }>>(() => {
    if (value) {
      try {
        const parsed = JSON.parse(value) as unknown;
        if (Array.isArray(parsed)) {
          return parsed.map((b, i) => ({
            label: typeof (b as TrustBadgeBase)?.label === "string" ? (b as TrustBadgeBase).label || "" : baseBadges[i]?.label || "",
            description: typeof (b as TrustBadgeBase)?.description === "string" ? (b as TrustBadgeBase).description || "" : baseBadges[i]?.description || "",
          }));
        }
      } catch {}
    }
    return baseBadges.map((b) => ({ label: b.label || "", description: b.description || "" }));
  }, [value, baseBadges]);

  const updateBadge = (index: number, label: string, description: string) => {
    const next = badges.map((b, i) => (i === index ? { label, description } : b));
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
            value={badge.label}
            placeholder={baseBadges[i]?.label}
            onChange={(e) => updateBadge(i, e.target.value, badge.description)}
            className={commonTextareaClass}
          />
          <textarea
            dir={dir}
            rows={2}
            value={badge.description}
            placeholder={baseBadges[i]?.description}
            onChange={(e) => updateBadge(i, badge.label, e.target.value)}
            className={commonTextareaClass}
          />
        </div>
      ))}
    </div>
  );
};

// Edits the four display values of the Digital Passport & Blockchain
// Provenance block for one language. Persisted as a serialized object with
// the same keys as the passport config.
