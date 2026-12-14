// components/admin/settings/CategoryTranslationsPanel.tsx
// Inline Content Translations panel for the Category Showcase block:
// per-language overrides for every category's custom display title. Empty
// fields fall back to the English base custom title (or the raw category
// name), mirroring the other inline translations panels.

"use client";

import React from "react";
import { X, Globe } from "lucide-react";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { adminTranslationLanguages } from "@/lib/custom-languages";
import type { CustomLanguageConfig } from "@/lib/custom-languages";

export interface CategoryTranslationEntry {
  name: string;
  baseTitle: string;
}

interface CategoryTranslationsPanelProps {
  open: boolean;
  activeLang: string;
  drafts: Record<string, Record<string, string>>;
  edited: Record<string, boolean>;
  isSaving: boolean;
  categories: CategoryTranslationEntry[];
  onLangChange: (code: string) => void;
  onFieldChange: (lang: string, categoryName: string, value: string) => void;
  onClose: () => void;
}

export default function CategoryTranslationsPanel({
  open,
  activeLang,
  drafts,
  edited,
  isSaving,
  categories,
  onLangChange,
  onFieldChange,
  onClose,
}: CategoryTranslationsPanelProps) {
  const storeSettings = useOptionalStoreSettings();
  const languages = adminTranslationLanguages(storeSettings?.languageConfig);

  if (!open) return null;

  const currentLang = activeLang || languages[0]?.code || "bn";
  const draft = drafts[currentLang] || {};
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

      <div className="flex items-center gap-2 pr-8">
        <Globe size={14} className="text-[var(--gold)]" />
        <span className="font-serif text-sm text-[var(--text)]">Category Title Translations</span>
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

      <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
        {categories.length === 0 && (
          <p className="text-[9px] text-[var(--muted)]">
            No categories found — add products with categories first.
          </p>
        )}
        {categories.map((cat) => (
          <div key={cat.name}>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
              {cat.name} <span className="normal-case text-[var(--muted)]">({currentLang})</span>
            </label>
            <input
              type="text"
              dir={isRtl ? "rtl" : "ltr"}
              value={draft[cat.name.toLowerCase()] ?? ""}
              onChange={(e) => onFieldChange(currentLang, cat.name, e.target.value)}
              placeholder={cat.baseTitle || cat.name}
              className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
            />
          </div>
        ))}
      </div>

      {isSaving && (
        <p className="text-[8.5px] uppercase tracking-wider text-[var(--muted)] font-bold">
          Saving translations...
        </p>
      )}
    </div>
  );
}
