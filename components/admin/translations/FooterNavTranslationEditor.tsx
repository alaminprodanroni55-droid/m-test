// components/admin/translations/FooterNavTranslationEditor.tsx
// Footer navigation columns translation editor: column titles and link labels.

"use client";

import React, { useMemo } from "react";
import type { FC } from "react";
import type { FooterNavBaseColumn } from "./editorTypes";

interface FooterNavTranslationEditorProps {
  baseColumns: Array<FooterNavBaseColumn>;
  value: string;
  dir: string;
  onChange: (next: string) => void;
}

export const FooterNavTranslationEditor: FC<FooterNavTranslationEditorProps> = ({ baseColumns, value, dir, onChange }) => {
  const columns = useMemo<FooterNavBaseColumn[]>(() => {
    if (value) {
      try {
        const parsed = JSON.parse(value) as unknown;
        if (Array.isArray(parsed)) return parsed as FooterNavBaseColumn[];
      } catch {}
    }
    return baseColumns.map((col) => ({
      ...col,
      links: (col.links || []).map((link) => ({ ...link })),
    }));
  }, [value, baseColumns]);

  const updateColumnTitle = (index: number, title: string) => {
    const next = columns.map((col, i) => (i === index ? { ...col, title } : col));
    onChange(JSON.stringify(next));
  };

  const updateLinkLabel = (cIdx: number, lIdx: number, label: string) => {
    const next = columns.map((col, i) =>
      i === cIdx
        ? {
            ...col,
            links: (col.links || []).map((link, l) => (l === lIdx ? { ...link, label } : link)),
          }
        : col
    );
    onChange(JSON.stringify(next));
  };

  const commonTextareaClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--gold)] outline-none";

  return (
    <div className="space-y-2.5">
      {columns.map((col, i) => (
        <div key={i} className="border border-[var(--border)]/60 rounded-lg p-3 bg-[var(--bg)]/60 space-y-2">
          <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold block">
            Column {i + 1}
          </span>
          <input
            dir={dir}
            type="text"
            value={col.title || ""}
            placeholder={baseColumns[i]?.title}
            onChange={(e) => updateColumnTitle(i, e.target.value)}
            className={commonTextareaClass}
          />
          {(col.links || []).map((link, l) => (
            <input
              key={l}
              dir={dir}
              type="text"
              value={link.label || ""}
              placeholder={baseColumns[i]?.links?.[l]?.label}
              onChange={(e) => updateLinkLabel(i, l, e.target.value)}
              className={commonTextareaClass}
            />
          ))}
        </div>
      ))}
    </div>
  );
};

// Per-link editor for the header/mobile navigation. Link order, hrefs and
// new-tab flags mirror the base admin configuration (Header and Mobile
// Navigation tab); only the displayed label of each top-level link and each
// sub-menu item is translated. Persisted as a serialized array that keeps
// every base property (id, href, children order) untouched.
