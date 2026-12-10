// components/admin/translations/TabTranslationEditor.tsx
// Per-tab translation editor: title/content text for admin-defined tabs.
// Tab order and count mirror the base product. Persisted as a serialized
// [{ title, content }] array.

"use client";

import React, { useMemo } from "react";
import type { FC } from "react";
import { toCustomTabs, cloneBaseTabs } from "@/lib/richBlockTranslations";
import type { CustomTab } from "./editorTypes";

// Per-tab editor for admin-defined custom/dynamic tabs. Tab order and count
// mirror the base product; only the displayed title and content text are
// translated. Persisted as a serialized [{ title, content }] array.
interface TabTranslationEditorProps {
  baseTabs: CustomTab[];
  value: string;
  dir: string;
  onChange: (next: string) => void;
}

export const TabTranslationEditor: FC<TabTranslationEditorProps> = ({ baseTabs, value, dir, onChange }) => {
  const tabs = useMemo(() => toCustomTabs(value) || cloneBaseTabs(baseTabs), [value, baseTabs]);

  const updateTab = (index: number, title: string, content: string) => {
    const next = tabs.map((tab, i) => (i === index ? { title, content } : tab));
    onChange(JSON.stringify(next));
  };

  const commonTextareaClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--gold)] outline-none";

  return (
    <div className="space-y-2.5">
      {tabs.map((tab, i) => (
        <div key={i} className="border border-[var(--border)]/60 rounded-lg p-3 bg-[var(--bg)]/60 space-y-2">
          <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold block">
            Tab {i + 1}
          </span>
          <input
            dir={dir}
            type="text"
            value={tab.title}
            placeholder={baseTabs[i]?.title}
            onChange={(e) => updateTab(i, e.target.value, tab.content)}
            className={commonTextareaClass}
          />
          <textarea
            dir={dir}
            rows={4}
            value={tab.content}
            placeholder={baseTabs[i]?.content}
            onChange={(e) => updateTab(i, tab.title, e.target.value)}
            className={commonTextareaClass}
          />
        </div>
      ))}
    </div>
  );
};

// Per-column editor for footer navigation columns. Column order, count, link
// hrefs, and new-tab flags mirror the base config; only column titles and link
// labels are translated. Persisted as a serialized [{ title, links }] array.
