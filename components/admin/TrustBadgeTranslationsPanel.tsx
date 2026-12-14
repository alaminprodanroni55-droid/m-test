// components/admin/TrustBadgeTranslationsPanel.tsx
// Inline Content Translations panel for the Universal Store Trust Badges
// manager: per-language overrides for each badge's title and short
// description. Entries merge into the base badges by order, so icons, ids
// and custom logos stay base-driven; empty fields fall back to the English
// base. Reuses the same structured editor as the Content Translations tab
// so both surfaces write an identical serialized [{ label, description }]
// array under the `trustBadges` model.

"use client";

import React from "react";
import { X, Globe } from "lucide-react";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { adminTranslationLanguages } from "@/lib/custom-languages";
import type { CustomLanguageConfig } from "@/lib/custom-languages";
import { StoreTrustBadgesTranslationEditor } from "@/components/admin/translations/StoreTrustBadgesTranslationEditor";

interface TrustBadgeTranslationsPanelProps {
  open: boolean;
  activeLang: string;
  drafts: Record<string, string>;
  edited: Record<string, boolean>;
  isSaving: boolean;
  baseBadges: Array<{ label: string; description: string }>;
  onLangChange: (code: string) => void;
  onDraftChange: (lang: string, serialized: string) => void;
  onClose: () => void;
}

export default function TrustBadgeTranslationsPanel({
  open,
  activeLang,
  drafts,
  edited,
  isSaving,
  baseBadges,
  onLangChange,
  onDraftChange,
  onClose,
}: TrustBadgeTranslationsPanelProps) {
  const storeSettings = useOptionalStoreSettings();
  const languages = adminTranslationLanguages(storeSettings?.languageConfig);

  if (!open) return null;

  const currentLang = activeLang || languages[0]?.code || "bn";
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
        <span className="font-serif text-sm text-[var(--text)]">Trust Badge Content Translations</span>
        <span className="text-[7.5px] uppercase tracking-wider text-[var(--muted)]">
          Entries merge by badge order — empty fields fall back to the English base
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

      <StoreTrustBadgesTranslationEditor
        baseBadges={baseBadges}
        value={drafts[currentLang] || ""}
        dir={isRtl ? "rtl" : "ltr"}
        onChange={(next) => onDraftChange(currentLang, next)}
      />

      {isSaving && (
        <p className="text-[8.5px] uppercase tracking-wider text-[var(--muted)] font-bold">
          Saving translations...
        </p>
      )}
    </div>
  );
}
