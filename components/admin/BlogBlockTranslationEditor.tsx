// components/admin/BlogBlockTranslationEditor.tsx
// Edits the text of each base editorial block for one language. Block order,
// types, and media URLs are frozen from the base article; only display text
// is translated. The draft is persisted as serialized JSON so the storefront
// renderer treats it exactly like any other block body. Moved here from the
// retired central Content Translations tab.

"use client";

import React, { useMemo } from "react";
import type { FC } from "react";
import { parseRichBlocks, cloneBaseBlocks, translateBlockText } from "@/lib/richBlockTranslations";
import type { RichDetailBlock } from "@/types/ecommerce";

const BLOCK_TYPE_LABELS: Record<RichDetailBlock["type"], string> = {
  title: "Section Title",
  paragraph: "Paragraph",
  bullet: "Bullet List",
  warning: "Quote (legacy)",
  quote: "Quote",
  image: "Image (shared media)",
  video: "Video (shared media)",
};

interface BlogBlockTranslationEditorProps {
  baseBlocks: RichDetailBlock[];
  value: string;
  dir: string;
  onChange: (next: string) => void;
}

export const BlogBlockTranslationEditor: FC<BlogBlockTranslationEditorProps> = ({ baseBlocks, value, dir, onChange }) => {
  const blocks = useMemo(() => parseRichBlocks(value) || cloneBaseBlocks(baseBlocks), [value, baseBlocks]);

  const updateBlock = (index: number, text: string, bullets: string[] | undefined) => {
    const next = blocks.map((block, i) => (i === index ? translateBlockText(block, text, bullets) : block));
    onChange(JSON.stringify(next));
  };

  const commonTextareaClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--gold)] outline-none";

  const inputFields = blocks.map((block, i) => {
    const readOnly = block.type === "image" || block.type === "video";
    return (
      <div key={i} className="border border-[var(--border)]/60 rounded-lg p-3 bg-[var(--bg)]/60">
        <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold block mb-1.5">
          Block {i + 1} &mdash; {BLOCK_TYPE_LABELS[block.type]}
        </span>
        {block.type === "bullet" ? (
          <textarea
            dir={dir}
            rows={4}
            value={(block.bullets || []).join("\n")}
            placeholder={(baseBlocks[i]?.bullets || []).join("\n")}
            onChange={(e) => updateBlock(i, block.content, e.target.value.split("\n"))}
            className={commonTextareaClass}
          />
        ) : readOnly ? (
          <span className="text-[11px] text-[var(--muted)] break-all">{block.content}</span>
        ) : block.type === "paragraph" ? (
          <textarea
            dir={dir}
            rows={4}
            value={block.content}
            placeholder={baseBlocks[i]?.content}
            onChange={(e) => updateBlock(i, e.target.value, undefined)}
            className={commonTextareaClass}
          />
        ) : (
          <input
            dir={dir}
            type="text"
            value={block.content}
            placeholder={baseBlocks[i]?.content}
            onChange={(e) => updateBlock(i, e.target.value, undefined)}
            className={commonTextareaClass}
          />
        )}
      </div>
    );
  });

  return <div className="space-y-2.5">{inputFields}</div>;
};
