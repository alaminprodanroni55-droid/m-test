// components/admin/NavTranslationsPanel.tsx
// Inline Content Translations panel for the Header & Mobile Navigation tab:
// per-language overrides for top-level menu labels and sub-menu dropdown
// labels (routes, order, and new-tab flags stay shared with the base config).
// Empty fields fall back to the English base, mirroring the footer's
// translations panel.

"use client";

import React from "react";
import { X, Globe } from "lucide-react";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { adminTranslationLanguages } from "@/lib/custom-languages";
import type { CustomLanguageConfig } from "@/lib/custom-languages";
import { HeaderNavTranslationEditor } from "./translations/HeaderNavTranslationEditor";
import type { NavLinkItem } from "@/lib/header-nav";

export interface NavTranslationDraft {
  headerNavConfig?: string;
}

export interface NavTranslationsController {
  activeLang: string;
  drafts: Record<string, NavTranslationDraft>;
  edited: Record<string, boolean>;
  onLangChange: (code: string) => void;
  onNavChange: (lang: string, value: string) => void;
}

interface NavTranslationsPanelProps {
  open: boolean;
  controller: NavTranslationsController;
  baseLinks: NavLinkItem[];
  onClose: () => void;
}

export default function NavTranslationsPanel({
  open,
  controller,
  baseLinks,
  onClose,
}: NavTranslationsPanelProps) {
  const storeSettings = useOptionalStoreSettings();
  const languages = adminTranslationLanguages(storeSettings?.languageConfig);

  if (!open) return null;

  const activeLang = controller.activeLang || languages[0]?.code || "bn";
  const draft = controller.drafts[activeLang] || {};
  const isRtl = languages.find((l) => l.code === activeLang)?.dir === "rtl";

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
        <span className="font-serif text-sm text-[var(--text)]">Navigation Content Translations</span>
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
        <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1.5">
          Menu Labels &amp; Sub-Menu Dropdown Items
        </label>
        <HeaderNavTranslationEditor
          baseLinks={baseLinks}
          value={draft.headerNavConfig ?? ""}
          dir={isRtl ? "rtl" : "ltr"}
          onChange={(next) => controller.onNavChange(activeLang, next)}
        />
      </div>
    </div>
  );
}
