// components/admin/SizeChartTranslationsPanel.tsx
// Inline Content Translations panel for the Sizing Directory: per-language
// overrides for a template's "How to Measure" instructions (custom text or
// bullet lines). Empty fields fall back to the English base text.

"use client";

import React from "react";
import { X, Globe } from "lucide-react";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { adminTranslationLanguages } from "@/lib/custom-languages";
import type { CustomLanguageConfig } from "@/lib/custom-languages";

export type SizeChartTranslationField = "instructions";
export interface SizeChartTranslationDraft {
  instructions: string;
}

// Parses stored per-template translations into drafts keyed by language.
export function parseSizeChartTranslations(raw: unknown): Record<string, SizeChartTranslationDraft> {
  let value: unknown = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return {};
    }
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  const drafts: Record<string, SizeChartTranslationDraft> = {};
  Object.entries(value as Record<string, unknown>).forEach(([lang, entry]) => {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) return;
    const e = entry as Record<string, unknown>;
    drafts[lang] = {
      instructions: typeof e.instructions === "string" ? e.instructions : "",
    };
  });
  return drafts;
}

interface SizeChartTranslationsPanelProps {
  open: boolean;
  activeLang: string;
  drafts: Record<string, SizeChartTranslationDraft>;
  edited: Record<string, boolean>;
  isSaving: boolean;
  baseName: string;
  baseInstructions: string;
  onLangChange: (code: string) => void;
  onFieldChange: (lang: string, field: SizeChartTranslationField, value: string) => void;
  onClose: () => void;
}

export default function SizeChartTranslationsPanel({
  open,
  activeLang,
  drafts,
  edited,
  isSaving,
  baseName,
  baseInstructions,
  onLangChange,
  onFieldChange,
  onClose,
}: SizeChartTranslationsPanelProps) {
  const storeSettings = useOptionalStoreSettings();
  const languages = adminTranslationLanguages(storeSettings?.languageConfig);

  if (!open) return null;

  const currentLang = activeLang || languages[0]?.code || "bn";
  const draft = drafts[currentLang] || { instructions: "" };
  const isRtl = languages.find((l) => l.code === currentLang)?.dir === "rtl";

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
        <span className="font-serif text-sm text-[var(--text)]">
          Sizing Template Translations{baseName ? `: ${baseName}` : ""}
        </span>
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
        <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
          How to Measure Instructions <span className="normal-case text-[var(--muted)]">({currentLang})</span>
        </label>
        <textarea
          rows={5}
          dir={isRtl ? "rtl" : "ltr"}
          value={draft.instructions}
          onChange={(e) => onFieldChange(currentLang, "instructions", e.target.value)}
          placeholder={baseInstructions || "Custom text or bullet lines (one per line)..."}
          className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-light resize-none"
        />
        <p className="text-[7.5px] text-[var(--muted)] mt-1">
          Bullet points: write each point on its own line.
        </p>
      </div>

      {isSaving && (
        <p className="text-[8.5px] uppercase tracking-wider text-[var(--muted)] font-bold">
          Saving translations...
        </p>
      )}
    </div>
  );
}
