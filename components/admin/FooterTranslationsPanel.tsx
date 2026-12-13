// components/admin/FooterTranslationsPanel.tsx
// Inline Content Translations panel for the Footer manager: per-language
// overrides for the brand bio, copyright tagline, and navigation column
// titles/labels (routes stay shared). Empty fields fall back to the English
// base, mirroring the product form's translations panel.

"use client";

import React from "react";
import { X, Globe } from "lucide-react";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { adminTranslationLanguages } from "@/lib/custom-languages";
import type { CustomLanguageConfig } from "@/lib/custom-languages";
import { FooterNavTranslationEditor } from "./translations/FooterNavTranslationEditor";
import type { AdminFooterColumn } from "@/types/admin";

export interface FooterTranslationDraft {
  footerBrandDesc?: string;
  footerCopyrightText?: string;
  footerNavConfig?: string;
}

export interface FooterTranslationsController {
  activeLang: string;
  drafts: Record<string, FooterTranslationDraft>;
  edited: Record<string, boolean>;
  onLangChange: (code: string) => void;
  onFieldChange: (lang: string, field: "footerBrandDesc" | "footerCopyrightText", value: string) => void;
  onNavChange: (lang: string, value: string) => void;
}

interface FooterTranslationsPanelProps {
  open: boolean;
  controller: FooterTranslationsController;
  baseBrandDesc: string;
  baseCopyright: string;
  baseColumns: AdminFooterColumn[];
  onClose: () => void;
}

export default function FooterTranslationsPanel({
  open,
  controller,
  baseBrandDesc,
  baseCopyright,
  baseColumns,
  onClose,
}: FooterTranslationsPanelProps) {
  const storeSettings = useOptionalStoreSettings();
  const languages = adminTranslationLanguages(storeSettings?.languageConfig);

  if (!open) return null;

  const activeLang = controller.activeLang || languages[0]?.code || "bn";
  const draft = controller.drafts[activeLang] || {};
  const isRtl = languages.find((l) => l.code === activeLang)?.dir === "rtl";

  const inputClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl p-3.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none font-light leading-relaxed";

  return (
    <div className="border-2 border-[var(--gold)]/40 rounded-2xl bg-[var(--bg)]/40 p-5 space-y-4 relative shadow-xl">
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
        <span className="font-serif text-sm text-[var(--text)]">Footer Content Translations</span>
        <span className="text-[7.5px] uppercase tracking-wider text-[var(--muted)]">
          Empty fields fall back to the English base — link routes stay shared
        </span>
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {languages.map((lang: CustomLanguageConfig) => (
          <button
            key={lang.code}
            type="button"
            onClick={() => controller.onLangChange(lang.code)}
            className={`px-2.5 py-1 rounded-lg text-[8.5px] font-bold uppercase tracking-wider border transition-all cursor-pointer flex items-center gap-1 ${
              activeLang === lang.code
                ? "bg-[var(--gold)] text-black border-[var(--gold)]"
                : "bg-[var(--bg)] text-[var(--muted)] border-[var(--border)] hover:border-[var(--gold)]"
            }`}
          >
            <span>{lang.flag}</span>
            <span>{lang.label}</span>
            {controller.edited[lang.code] && (
              <span className="text-[6.5px] bg-green-500/20 text-green-600 rounded px-0.5">edit</span>
            )}
          </button>
        ))}
      </div>

      <div>
        <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
          Footer Brand Bio Description <span className="normal-case text-[var(--muted)]">({activeLang})</span>
        </label>
        <textarea
          rows={3}
          dir={isRtl ? "rtl" : "ltr"}
          value={draft.footerBrandDesc ?? ""}
          onChange={(e) => controller.onFieldChange(activeLang, "footerBrandDesc", e.target.value)}
          placeholder={baseBrandDesc || "Established on the philosophy of patience and precision..."}
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
          Bottom Copyright Tagline Text <span className="normal-case text-[var(--muted)]">({activeLang})</span>
        </label>
        <input
          type="text"
          dir={isRtl ? "rtl" : "ltr"}
          value={draft.footerCopyrightText ?? ""}
          onChange={(e) => controller.onFieldChange(activeLang, "footerCopyrightText", e.target.value)}
          placeholder={baseCopyright || "e.g., reserves. All rights protected."}
          className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-mono font-medium"
        />
      </div>

      <div>
        <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1.5">
          Navigation Link Columns — titles &amp; link labels
        </label>
        <FooterNavTranslationEditor
          baseColumns={baseColumns}
          value={draft.footerNavConfig ?? ""}
          dir={isRtl ? "rtl" : "ltr"}
          onChange={(next) => controller.onNavChange(activeLang, next)}
        />
      </div>
    </div>
  );
}
