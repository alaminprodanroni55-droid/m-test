// components/admin/settings/CampaignTranslationsPanel.tsx
// Inline Content Translations panel for the Flash Sale & Deal of the Day
// campaign timers block: per-language overrides for the Flash Sale main
// title, its top badge tagline, and the Deal of the Day badge. Empty fields
// fall back to the English base, mirroring the other inline panels.

"use client";

import React from "react";
import { X, Globe } from "lucide-react";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { adminTranslationLanguages } from "@/lib/custom-languages";
import type { CustomLanguageConfig } from "@/lib/custom-languages";

export type CampaignTranslationField = "flashTitle" | "flashBadge" | "dealBadge";
export type CampaignTranslationDraft = Partial<Record<CampaignTranslationField, string>>;

interface CampaignTranslationsPanelProps {
  open: boolean;
  activeLang: string;
  drafts: Record<string, CampaignTranslationDraft>;
  edited: Record<string, boolean>;
  isSaving: boolean;
  onLangChange: (code: string) => void;
  onFieldChange: (lang: string, field: CampaignTranslationField, value: string) => void;
  baseFlashTitle: string;
  baseFlashBadge: string;
  baseDealBadge: string;
  onClose: () => void;
}

export default function CampaignTranslationsPanel({
  open,
  activeLang,
  drafts,
  edited,
  isSaving,
  onLangChange,
  onFieldChange,
  baseFlashTitle,
  baseFlashBadge,
  baseDealBadge,
  onClose,
}: CampaignTranslationsPanelProps) {
  const storeSettings = useOptionalStoreSettings();
  const languages = adminTranslationLanguages(storeSettings?.languageConfig);

  if (!open) return null;

  const currentLang = activeLang || languages[0]?.code || "bn";
  const draft = drafts[currentLang] || {};
  const isRtl = languages.find((l) => l.code === currentLang)?.dir === "rtl";

  const inputClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-light";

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

      <div className="flex items-center gap-2 pr-8">
        <Globe size={14} className="text-[var(--gold)]" />
        <span className="font-serif text-sm text-[var(--text)]">Campaign Content Translations</span>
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
        {fieldLabel("Flash Sale — Main Title")}
        <input
          type="text"
          dir={isRtl ? "rtl" : "ltr"}
          value={draft.flashTitle ?? ""}
          onChange={(e) => onFieldChange(currentLang, "flashTitle", e.target.value)}
          placeholder={baseFlashTitle || "e.g. Flash Sale"}
          className={inputClass}
        />
      </div>

      <div>
        {fieldLabel("Flash Sale — Top Badge Tagline")}
        <input
          type="text"
          dir={isRtl ? "rtl" : "ltr"}
          value={draft.flashBadge ?? ""}
          onChange={(e) => onFieldChange(currentLang, "flashBadge", e.target.value)}
          placeholder={baseFlashBadge || "e.g. Limited Private Selection"}
          className={inputClass}
        />
      </div>

      <div>
        {fieldLabel("Deal of the Day — Badge")}
        <input
          type="text"
          dir={isRtl ? "rtl" : "ltr"}
          value={draft.dealBadge ?? ""}
          onChange={(e) => onFieldChange(currentLang, "dealBadge", e.target.value)}
          placeholder={baseDealBadge || "e.g. Deal of the Day"}
          className={inputClass}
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
