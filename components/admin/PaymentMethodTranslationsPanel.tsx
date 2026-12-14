// components/admin/PaymentMethodTranslationsPanel.tsx
// Inline Content Translations panel for the Banking & MFS gateway manager:
// per-language overrides for a payment method's name and its structured
// instruction blocks (title / paragraph / bullet / warning — image blocks
// stay base-driven since a QR code needs no translation). Empty fields fall
// back to the English base; block order mirrors the base list.

"use client";

import React, { useMemo } from "react";
import { X, Globe } from "lucide-react";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { adminTranslationLanguages } from "@/lib/custom-languages";
import type { CustomLanguageConfig } from "@/lib/custom-languages";
import type { AdminGatewayBlock } from "@/types/admin";

export type PaymentTranslationField = "name" | "instructions";
export interface PaymentTranslationDraft {
  name: string;
  instructions: string;
}

// Parses stored per-method translations into drafts keyed by language.
export function parsePaymentTranslations(raw: unknown): Record<string, PaymentTranslationDraft> {
  let value: unknown = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return {};
    }
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  const drafts: Record<string, PaymentTranslationDraft> = {};
  Object.entries(value as Record<string, unknown>).forEach(([lang, entry]) => {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) return;
    const e = entry as Record<string, unknown>;
    drafts[lang] = {
      name: typeof e.name === "string" ? e.name : "",
      instructions: typeof e.instructions === "string" ? e.instructions : "",
    };
  });
  return drafts;
}

interface InstructionsBlocksEditorProps {
  baseBlocks: AdminGatewayBlock[];
  value: string;
  dir: string;
  onChange: (next: string) => void;
}

// Structured per-language instructions editor. Seeds from the base blocks
// when the language has no stored override yet and emits the full serialized
// block array on every change — the same whole-JSON-per-language shape the
// storefront's block renderer already understands.
function InstructionsBlocksEditor({ baseBlocks, value, dir, onChange }: InstructionsBlocksEditorProps) {
  const blocks = useMemo<AdminGatewayBlock[]>(() => {
    if (value) {
      try {
        const parsed = JSON.parse(value) as unknown;
        if (Array.isArray(parsed)) return parsed as AdminGatewayBlock[];
      } catch {}
    }
    return baseBlocks.map((b) => ({ ...b, bullets: b.bullets ? [...b.bullets] : undefined }));
  }, [value, baseBlocks]);

  const commit = (next: AdminGatewayBlock[]) => onChange(JSON.stringify(next));

  const updateBlock = (idx: number, patch: Partial<AdminGatewayBlock>) => {
    commit(blocks.map((b, i) => (i === idx ? { ...b, ...patch } : b)));
  };

  const inputClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--gold)] outline-none";

  return (
    <div className="space-y-2.5">
      {blocks.map((block, idx) => (
        <div key={idx} className="border border-[var(--border)]/60 rounded-lg p-3 bg-[var(--bg)]/60 space-y-2">
          <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold block">
            Block #{idx + 1} ({block.type})
          </span>
          {block.type === "image" ? (
            <p className="text-[9px] text-[var(--muted)] font-light">
              Image blocks (QR codes) stay shared across languages.
            </p>
          ) : block.type === "bullet" ? (
            <div className="space-y-1.5">
              {(block.bullets || []).map((bull, bi) => (
                <input
                  key={bi}
                  dir={dir}
                  type="text"
                  value={bull}
                  placeholder={baseBlocks[idx]?.bullets?.[bi] || `Step #${bi + 1}`}
                  onChange={(e) => {
                    const bullets = [...(block.bullets || [])];
                    bullets[bi] = e.target.value;
                    updateBlock(idx, { bullets });
                  }}
                  className={inputClass}
                />
              ))}
              <button
                type="button"
                onClick={() => updateBlock(idx, { bullets: [...(block.bullets || []), ""] })}
                className="text-[8px] uppercase tracking-wider text-[var(--gold)] border border-[var(--gold)]/20 px-2 py-0.5 rounded cursor-pointer"
              >
                + Add Step
              </button>
            </div>
          ) : (
            <textarea
              rows={block.type === "paragraph" ? 2 : 1}
              dir={dir}
              value={block.content}
              placeholder={baseBlocks[idx]?.content || `Enter ${block.type} text...`}
              onChange={(e) => updateBlock(idx, { content: e.target.value })}
              className={`${inputClass} resize-none`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

interface PaymentMethodTranslationsPanelProps {
  open: boolean;
  activeLang: string;
  drafts: Record<string, PaymentTranslationDraft>;
  edited: Record<string, boolean>;
  isSaving: boolean;
  baseName: string;
  baseBlocks: AdminGatewayBlock[];
  onLangChange: (code: string) => void;
  onFieldChange: (lang: string, field: PaymentTranslationField, value: string) => void;
  onClose: () => void;
}

export default function PaymentMethodTranslationsPanel({
  open,
  activeLang,
  drafts,
  edited,
  isSaving,
  baseName,
  baseBlocks,
  onLangChange,
  onFieldChange,
  onClose,
}: PaymentMethodTranslationsPanelProps) {
  const storeSettings = useOptionalStoreSettings();
  const languages = adminTranslationLanguages(storeSettings?.languageConfig);

  if (!open) return null;

  const currentLang = activeLang || languages[0]?.code || "bn";
  const draft = drafts[currentLang] || { name: "", instructions: "" };
  const isRtl = languages.find((l) => l.code === currentLang)?.dir === "rtl";

  const fieldLabel = (label: string) => (
    <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
      {label} <span className="normal-case text-[var(--muted)]">({currentLang})</span>
    </label>
  );

  return (
    <div className="border-2 border-[var(--gold)]/40 rounded-2xl bg-[var(--bg)]/40 p-5 space-y-4 relative shadow-xl animate-fadein">
      <button
        type="button"
        onClick={onClose}
        className="absolute top-3 right-3 text-[var(--muted)] hover:text-white cursor-pointer"
        title="Close translations panel"
      >
        <X size={15} />
      </button>

      <div className="flex items-center gap-2 pr-8 flex-wrap">
        <Globe size={14} className="text-[var(--gold)]" />
        <span className="font-serif text-sm text-[var(--text)]">Payment Method Translations</span>
        <span className="text-[7.5px] uppercase tracking-wider text-[var(--muted)]">
          Empty fields fall back to the English base
        </span>
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {languages.map((lang: CustomLanguageConfig) => (
          <button
            key={lang.code}
            type="button"
            onClick={() => onLangChange(lang.code)}
            className={`px-2.5 py-1 rounded-lg text-[8.5px] font-bold uppercase tracking-wider border transition-all cursor-pointer flex items-center gap-1 ${
              currentLang === lang.code
                ? "bg-[var(--gold)] text-black border-[var(--gold)]"
                : "bg-[var(--bg)] text-[var(--muted)] border-[var(--border)] hover:border-[var(--gold)]"
            }`}
          >
            <span>{lang.flag}</span>
            <span>{lang.label}</span>
            {edited[lang.code] && (
              <span className="text-[6.5px] bg-green-500/20 text-green-600 rounded px-0.5">edit</span>
            )}
          </button>
        ))}
      </div>

      <div>
        {fieldLabel("Method Name")}
        <input
          type="text"
          dir={isRtl ? "rtl" : "ltr"}
          value={draft.name}
          onChange={(e) => onFieldChange(currentLang, "name", e.target.value)}
          placeholder={baseName || "e.g. bKash, Bank Transfer"}
          className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-light"
        />
      </div>

      <div>
        {fieldLabel("Structured Instructions")}
        <InstructionsBlocksEditor
          baseBlocks={baseBlocks}
          value={draft.instructions}
          dir={isRtl ? "rtl" : "ltr"}
          onChange={(next) => onFieldChange(currentLang, "instructions", next)}
        />
      </div>

      {isSaving && (
        <p className="text-[8.5px] uppercase tracking-wider text-[var(--muted)] font-bold">
          Saving translations...
        </p>
      )}
    </div>
  );
}
