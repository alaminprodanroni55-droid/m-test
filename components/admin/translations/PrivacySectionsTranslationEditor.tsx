// components/admin/translations/PrivacySectionsTranslationEditor.tsx
// Privacy policy sections translation editor. Section order and count mirror
// the base sections configured in the Page Manager; only the displayed title
// and body are translated. Persisted as a serialized [{ title, body }] array
// merged by index on the storefront.

"use client";

import React, { useMemo } from "react";
import type { FC } from "react";
import type { PrivacySectionBase } from "./editorTypes";

interface PrivacySectionsTranslationEditorProps {
  baseSections: PrivacySectionBase[];
  value: string;
  dir: string;
  onChange: (next: string) => void;
}

export const PrivacySectionsTranslationEditor: FC<PrivacySectionsTranslationEditorProps> = ({ baseSections, value, dir, onChange }) => {
  const sections = useMemo<Array<PrivacySectionBase>>(() => {
    if (value) {
      try {
        const parsed = JSON.parse(value) as unknown;
        if (Array.isArray(parsed)) return parsed as Array<PrivacySectionBase>;
      } catch {}
    }
    return baseSections.map((section) => ({ ...section }));
  }, [value, baseSections]);

  const updateSection = (idx: number, prop: "title" | "body", text: string) => {
    const next = sections.map((section, i) => (i === idx ? { ...section, [prop]: text } : section));
    onChange(JSON.stringify(next));
  };

  const commonClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--gold)] outline-none";

  return (
    <div className="space-y-2.5">
      {sections.map((section, i) => (
        <div key={i} className="border border-[var(--border)]/60 rounded-lg p-3 bg-[var(--bg)]/60 space-y-2">
          <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold block">
            Section {i + 1}
          </span>
          <input
            dir={dir}
            type="text"
            value={section.title || ""}
            placeholder={baseSections[i]?.title || "Title"}
            onChange={(e) => updateSection(i, "title", e.target.value)}
            className={commonClass}
          />
          <textarea
            dir={dir}
            rows={3}
            value={section.body || ""}
            placeholder={baseSections[i]?.body || "Body"}
            onChange={(e) => updateSection(i, "body", e.target.value)}
            className={`${commonClass} resize-none`}
          />
        </div>
      ))}
    </div>
  );
};
