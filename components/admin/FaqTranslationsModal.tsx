// components/admin/FaqTranslationsModal.tsx
// Per-item Content Translations modal for the FAQ Directory tab, mirroring the
// Maison Journal translations modal. Each supported language (built-in
// Bengali/Arabic plus the store's configured custom languages) gets overrides
// for the FAQ's question and answer, saved through the shared
// PUT /api/admin/translations endpoint into the item's `translations` JSON
// column. Empty fields fall back to the English base on the storefront.

"use client";

import React, { useEffect, useMemo, useState } from "react";
import { X, Globe } from "lucide-react";

import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import { adminTranslationLanguages } from "@/lib/custom-languages";
import type { CustomLanguageConfig } from "@/lib/custom-languages";
import { TRANSLATABLE_FIELDS } from "@/lib/i18n-content";

const FAQ_FIELDS = TRANSLATABLE_FIELDS.faq;

const FIELD_LABELS: Record<string, string> = {
  question: "Question",
  answer: "Answer",
};

type Drafts = Record<string, Record<string, string>>;

export interface TranslatableFaqItem {
  id: string;
  question: string;
  translations?: unknown;
}

interface FaqTranslationsModalProps {
  open: boolean;
  onClose: () => void;
  item: TranslatableFaqItem | null;
  onSaved?: () => void;
}

// Parses the stored per-language overrides, accepting either a JSON string or
// an already-parsed object. Malformed data yields an empty draft so the form
// always renders usable inputs.
function parseStoredTranslations(raw: unknown): Record<string, Record<string, string>> {
  let parsed: unknown = raw;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return {};
    }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  const result: Record<string, Record<string, string>> = {};
  Object.entries(parsed as Record<string, unknown>).forEach(([lang, entry]) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return;
    const fields: Record<string, string> = {};
    Object.entries(entry as Record<string, unknown>).forEach(([field, value]) => {
      if (typeof value === "string") fields[field] = value;
    });
    result[lang] = fields;
  });
  return result;
}

export default function FaqTranslationsModal({
  open,
  onClose,
  item,
  onSaved,
}: FaqTranslationsModalProps) {
  const storeSettings = useOptionalStoreSettings();
  const { showToast } = useFeedback();

  const languages = useMemo(
    () => adminTranslationLanguages(storeSettings?.languageConfig),
    [storeSettings?.languageConfig]
  );

  const [activeLang, setActiveLang] = useState("bn");
  const [drafts, setDrafts] = useState<Drafts>({});
  const [edited, setEdited] = useState<Record<string, boolean>>({});
  const [isSaving, setIsSaving] = useState(false);

  // Seed drafts from the stored overrides each time the modal opens for an
  // item, so the form always reflects what is saved in the database.
  useEffect(() => {
    if (!open || !item) return;
    const stored = parseStoredTranslations(item.translations);
    const seeded: Drafts = {};
    languages.forEach((lang: CustomLanguageConfig) => {
      seeded[lang.code] = { ...(stored[lang.code] || {}) };
      FAQ_FIELDS.forEach((field) => {
        if (seeded[lang.code][field] === undefined) seeded[lang.code][field] = "";
      });
    });
    setDrafts(seeded);
    setEdited({});
    setActiveLang(languages[0]?.code || "bn");
  }, [open, item, languages]);

  if (!open || !item) return null;

  const activeDraft = drafts[activeLang] || {};

  const updateField = (lang: string, field: string, value: string) => {
    setDrafts((prev) => ({ ...prev, [lang]: { ...prev[lang], [field]: value } }));
    setEdited((prev) => ({ ...prev, [lang]: true }));
  };

  const handleSaveTranslations = async () => {
    const editedLangs = Object.keys(edited).filter((lang) => edited[lang]);
    if (editedLangs.length === 0) {
      showToast("No translation changes to save.", "info");
      return;
    }

    setIsSaving(true);
    let failures = 0;
    for (const lang of editedLangs) {
      const values: Record<string, string> = {};
      FAQ_FIELDS.forEach((field) => {
        const value = drafts[lang]?.[field];
        if (typeof value === "string") values[field] = value;
      });
      try {
        const res = await fetch("/api/admin/translations", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: "faq", id: item.id, language: lang, values }),
        });
        if (!res.ok) failures += 1;
      } catch {
        failures += 1;
      }
    }

    if (failures === 0) {
      setEdited({});
      showToast(`FAQ translations saved for ${editedLangs.length} language(s).`, "success");
      onSaved?.();
      onClose();
    } else {
      showToast(`${failures} language(s) failed to save. Please try again.`, "error");
    }
    setIsSaving(false);
  };

  const inputClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-light";

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[300] animate-fadein"
      />
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95%] max-w-xl max-h-[88vh] overflow-y-auto no-scrollbar bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-2xl z-[350] animate-fadein text-left font-sans select-none">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-[var(--muted)] hover:text-white cursor-pointer"
          title="Close translations"
        >
          <X size={15} />
        </button>

        <div className="flex items-center gap-2 mb-1 pr-8">
          <Globe size={14} className="text-[var(--gold)]" />
          <span className="font-serif text-sm font-semibold text-[var(--text)]">
            FAQ Translations
          </span>
        </div>
        <p className="text-[10px] text-[var(--muted)] mb-4 truncate">
          {item.question} &mdash; empty fields fall back to the English base
        </p>

        {/* Language tabs */}
        <div className="flex gap-1.5 flex-wrap mb-4">
          {languages.map((lang: CustomLanguageConfig) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setActiveLang(lang.code)}
              className={`px-2.5 py-1 rounded-lg text-[8.5px] font-bold uppercase tracking-wider border transition-all cursor-pointer flex items-center gap-1 ${
                activeLang === lang.code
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

        {/* Per-field overrides for the active language */}
        <div className="space-y-3.5" dir={languages.find((l) => l.code === activeLang)?.dir === "rtl" ? "rtl" : "ltr"}>
          {FAQ_FIELDS.map((field) => (
            <div key={field}>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                {FIELD_LABELS[field] || field}{" "}
                <span className="normal-case text-[var(--muted)]">({activeLang})</span>
              </label>
              {field === "answer" ? (
                <textarea
                  rows={4}
                  value={activeDraft[field] || ""}
                  onChange={(e) => updateField(activeLang, field, e.target.value)}
                  placeholder={`Translated answer (${activeLang})...`}
                  className={`${inputClass} resize-none`}
                />
              ) : (
                <input
                  type="text"
                  value={activeDraft[field] || ""}
                  onChange={(e) => updateField(activeLang, field, e.target.value)}
                  placeholder={`Translated question (${activeLang})...`}
                  className={inputClass}
                />
              )}
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 mt-6">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-[9px] font-bold uppercase tracking-wider text-[var(--muted)] border border-[var(--border)] hover:text-[var(--text)] transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveTranslations}
            disabled={isSaving}
            className="px-5 py-2 rounded-xl text-[9px] font-bold uppercase tracking-wider text-black bg-[var(--gold)] hover:bg-white transition-all cursor-pointer shadow-md active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? "Saving..." : "Save Translations"}
          </button>
        </div>
      </div>
    </>
  );
}
