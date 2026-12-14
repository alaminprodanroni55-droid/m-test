// components/admin/OutletTranslationsPanel.tsx
// Inline Content Translations panel for the Flagship Outlets manager:
// per-language overrides for the outlet name, city, and street address.
// Empty fields fall back to the English base, mirroring the product form's
// translations panel.

"use client";

import React from "react";
import { X, Globe } from "lucide-react";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { adminTranslationLanguages } from "@/lib/custom-languages";
import type { CustomLanguageConfig } from "@/lib/custom-languages";

export type OutletTranslationField = "name" | "city" | "address";
export type OutletTranslationDraft = Partial<Record<OutletTranslationField, string>>;

interface OutletTranslationsPanelProps {
  open: boolean;
  activeLang: string;
  drafts: Record<string, OutletTranslationDraft>;
  edited: Record<string, boolean>;
  isSaving: boolean;
  onLangChange: (code: string) => void;
  onFieldChange: (lang: string, field: OutletTranslationField, value: string) => void;
  baseName: string;
  baseCity: string;
  baseAddress: string;
  onClose: () => void;
}

export default function OutletTranslationsPanel({
  open,
  activeLang,
  drafts,
  edited,
  isSaving,
  onLangChange,
  onFieldChange,
  baseName,
  baseCity,
  baseAddress,
  onClose,
}: OutletTranslationsPanelProps) {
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
        <span className="font-serif text-sm text-[var(--text)]">Outlet Content Translations</span>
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
        {fieldLabel("Outlet / Boutique Name")}
        <input
          type="text"
          dir={isRtl ? "rtl" : "ltr"}
          value={draft.name ?? ""}
          onChange={(e) => onFieldChange(currentLang, "name", e.target.value)}
          placeholder={baseName || "e.g. Maison Fifth Avenue"}
          className={inputClass}
        />
      </div>

      <div>
        {fieldLabel("City Name")}
        <input
          type="text"
          dir={isRtl ? "rtl" : "ltr"}
          value={draft.city ?? ""}
          onChange={(e) => onFieldChange(currentLang, "city", e.target.value)}
          placeholder={baseCity || "e.g. New York"}
          className={inputClass}
        />
      </div>

      <div>
        {fieldLabel("Full Street Address")}
        <textarea
          rows={2}
          dir={isRtl ? "rtl" : "ltr"}
          value={draft.address ?? ""}
          onChange={(e) => onFieldChange(currentLang, "address", e.target.value)}
          placeholder={baseAddress || "e.g. 725 5th Ave, New York, NY 10022"}
          className={`${inputClass} resize-none leading-relaxed`}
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
