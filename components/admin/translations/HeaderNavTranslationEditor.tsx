// components/admin/translations/HeaderNavTranslationEditor.tsx
// Header/mobile navigation translation editor: top-level labels and
// sub-menu item labels.

"use client";

import React, { useMemo } from "react";
import type { FC } from "react";
import type { HeaderNavBaseLink } from "./editorTypes";

interface HeaderNavTranslationEditorProps {
  baseLinks: Array<HeaderNavBaseLink>;
  value: string;
  dir: string;
  onChange: (next: string) => void;
}

export const HeaderNavTranslationEditor: FC<HeaderNavTranslationEditorProps> = ({ baseLinks, value, dir, onChange }) => {
  const links = useMemo<Array<HeaderNavBaseLink>>(() => {
    if (value) {
      try {
        const parsed = JSON.parse(value) as unknown;
        if (Array.isArray(parsed)) return parsed as Array<HeaderNavBaseLink>;
      } catch {}
    }
    return baseLinks.map((link) => ({
      ...link,
      children: (link.children || []).map((sub) => ({ ...sub })),
    }));
  }, [value, baseLinks]);

  const updateLabel = (idx: number, label: string) => {
    const next = links.map((link, i) => (i === idx ? { ...link, label } : link));
    onChange(JSON.stringify(next));
  };

  const updateSubLabel = (idx: number, subIdx: number, label: string) => {
    const next = links.map((link, i) =>
      i === idx
        ? {
            ...link,
            children: (link.children || []).map((sub, s) => (s === subIdx ? { ...sub, label } : sub)),
          }
        : link
    );
    onChange(JSON.stringify(next));
  };

  const commonTextareaClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--gold)] outline-none";

  return (
    <div className="space-y-2.5">
      {links.map((link, i) => (
        <div key={i} className="border border-[var(--border)]/60 rounded-lg p-3 bg-[var(--bg)]/60 space-y-2">
          <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold block">
            Link {i + 1}
          </span>
          <input
            dir={dir}
            type="text"
            value={link.label || ""}
            placeholder={baseLinks[i]?.label || "Menu Label"}
            onChange={(e) => updateLabel(i, e.target.value)}
            className={commonTextareaClass}
          />
          {(link.children || []).map((sub, s) => (
            <div key={s} className="pl-3 border-l border-[var(--border)]/60 space-y-1">
              <span className="text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold block">
                Sub-Menu {s + 1}
              </span>
              <input
                dir={dir}
                type="text"
                value={sub.label || ""}
                placeholder={baseLinks[i]?.children?.[s]?.label || "Sub-Menu Label"}
                onChange={(e) => updateSubLabel(i, s, e.target.value)}
                className={commonTextareaClass}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

// Per-list editor for universal store trust badges. Badge order, icons, and
// custom logos mirror the base admin configuration; only the displayed label
// and description are translated. Persisted as a serialized array that keeps
// every base badge property (id, iconName, customLogoUrl) untouched.
