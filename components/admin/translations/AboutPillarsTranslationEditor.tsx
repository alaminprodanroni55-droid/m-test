// components/admin/translations/AboutPillarsTranslationEditor.tsx
// About page brand-pillars translation editor. Pillar order, icons, and count
// mirror the base pillars configured in the Page Manager; only the displayed
// title and body are translated. Persisted as a serialized
// [{ title, body }] array merged by index on the storefront.

"use client";

import React, { useMemo } from "react";
import type { FC } from "react";
import type { AboutPillarBase } from "./editorTypes";

interface AboutPillarsTranslationEditorProps {
  basePillars: AboutPillarBase[];
  value: string;
  dir: string;
  onChange: (next: string) => void;
}

export const AboutPillarsTranslationEditor: FC<AboutPillarsTranslationEditorProps> = ({ basePillars, value, dir, onChange }) => {
  const pillars = useMemo<Array<AboutPillarBase>>(() => {
    if (value) {
      try {
        const parsed = JSON.parse(value) as unknown;
        if (Array.isArray(parsed)) return parsed as Array<AboutPillarBase>;
      } catch {}
    }
    return basePillars.map((pillar) => ({ ...pillar }));
  }, [value, basePillars]);

  const updatePillar = (idx: number, prop: "title" | "body", text: string) => {
    const next = pillars.map((pillar, i) => (i === idx ? { ...pillar, [prop]: text } : pillar));
    onChange(JSON.stringify(next));
  };

  const commonClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--gold)] outline-none";

  return (
    <div className="space-y-2.5">
      {pillars.map((pillar, i) => (
        <div key={i} className="border border-[var(--border)]/60 rounded-lg p-3 bg-[var(--bg)]/60 space-y-2">
          <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold block">
            Pillar {i + 1}
          </span>
          <input
            dir={dir}
            type="text"
            value={pillar.title || ""}
            placeholder={basePillars[i]?.title || "Title"}
            onChange={(e) => updatePillar(i, "title", e.target.value)}
            className={commonClass}
          />
          <textarea
            dir={dir}
            rows={2}
            value={pillar.body || ""}
            placeholder={basePillars[i]?.body || "Body"}
            onChange={(e) => updatePillar(i, "body", e.target.value)}
            className={`${commonClass} resize-none`}
          />
        </div>
      ))}
    </div>
  );
};
