// components/admin/PageTranslationsPanel.tsx
// Inline Content Translations panel for the Page Manager tab: per-language
// overrides for one managed page's fields, mirroring the video banner
// translations panel. Plain fields save as strings through the shared
// PUT /api/admin/translations endpoint; section-list fields
// (aboutPillarsConfig, privacySectionsConfig, termsSectionsConfig,
// refundSectionsConfig) are edited as structured per-section inputs and
// stored as a serialized [{ title, body }] array aligned by index with the
// English base — the same shape localizeAboutPillars and the section
// resolvers read on the storefront. Empty fields fall back to the English
// base.

"use client";

import React, { useEffect, useState } from "react";
import { X, Globe, Save } from "lucide-react";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import { adminTranslationLanguages } from "@/lib/custom-languages";
import type { CustomLanguageConfig } from "@/lib/custom-languages";
import { TRANSLATABLE_FIELDS } from "@/lib/i18n-content";

export type PageTranslationModel =
  | "aboutPage"
  | "faqPage"
  | "contactPage"
  | "privacyPage"
  | "termsPage"
  | "refundPage";

interface PageTranslationsPanelProps {
  open: boolean;
  onClose: () => void;
  model: PageTranslationModel;
  baseTexts: Record<string, string>;
  baseSections?: { title: string; body: string }[];
}

const PAGE_MODEL_CONFIG: Record<
  PageTranslationModel,
  {
    fields: readonly string[];
    labels: Record<string, string>;
    sectionField?: string;
    sectionLabels?: { title: string; body: string };
  }
> = {
  aboutPage: {
    fields: TRANSLATABLE_FIELDS.aboutPage,
    labels: {
      aboutEstablished: "Established Line",
      aboutStoryTitle: "Story Title",
      aboutHeroImageAlt: "Hero Image Alt Text",
      aboutRootsKicker: "Roots Kicker",
      aboutRootsTitle: "Roots Title",
      aboutRootsP1: "Roots Paragraph 1",
      aboutRootsP2: "Roots Paragraph 2",
      aboutPillarsConfig: "Quality Pillars",
    },
    sectionField: "aboutPillarsConfig",
    sectionLabels: { title: "Pillar Title", body: "Pillar Body" },
  },
  faqPage: {
    fields: TRANSLATABLE_FIELDS.faqPage,
    labels: { faqKicker: "Kicker", faqTitle: "Page Title" },
  },
  contactPage: {
    fields: TRANSLATABLE_FIELDS.contactPage,
    labels: {
      contactKicker: "Kicker",
      contactTitle: "Page Title",
      contactAtelierHeading: "Atelier Heading",
      contactHoursValue: "Hours Value",
      contactFormTitle: "Form Title",
    },
  },
  privacyPage: {
    fields: TRANSLATABLE_FIELDS.privacyPage,
    labels: {
      privacyKicker: "Kicker",
      privacyTitle: "Page Title",
      privacySectionsConfig: "Policy Sections",
    },
    sectionField: "privacySectionsConfig",
    sectionLabels: { title: "Section Title", body: "Section Body" },
  },
  termsPage: {
    fields: TRANSLATABLE_FIELDS.termsPage,
    labels: {
      termsKicker: "Kicker",
      termsTitle: "Page Title",
      termsSectionsConfig: "Terms Sections",
    },
    sectionField: "termsSectionsConfig",
    sectionLabels: { title: "Section Title", body: "Section Body" },
  },
  refundPage: {
    fields: TRANSLATABLE_FIELDS.refundPage,
    labels: {
      refundKicker: "Kicker",
      refundTitle: "Page Title",
      refundSectionsConfig: "Refund Policy Sections",
    },
    sectionField: "refundSectionsConfig",
    sectionLabels: { title: "Section Title", body: "Section Body" },
  },
};

const MULTILINE_FIELDS = new Set(["aboutRootsP1", "aboutRootsP2"]);

type Drafts = Record<string, Record<string, string>>;

// Parses a stored section-array override into { title, body } rows aligned to
// the English base length. Malformed or hostile JSON yields empty rows so the
// editor always renders a usable form.
function parseSectionDraft(raw: unknown, count: number): { title: string; body: string }[] {
  let parsed: unknown = raw;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      parsed = null;
    }
  }
  const rows = Array.isArray(parsed) ? parsed : [];
  return Array.from({ length: count }, (_, i) => {
    const row = rows[i];
    const obj = row && typeof row === "object" && !Array.isArray(row) ? (row as Record<string, unknown>) : {};
    return {
      title: typeof obj.title === "string" ? obj.title : "",
      body: typeof obj.body === "string" ? obj.body : "",
    };
  });
}

export default function PageTranslationsPanel({
  open,
  onClose,
  model,
  baseTexts,
  baseSections = [],
}: PageTranslationsPanelProps) {
  const storeSettings = useOptionalStoreSettings();
  const { showToast } = useFeedback();

  const config = PAGE_MODEL_CONFIG[model];
  const sectionField = config.sectionField;
  const languages = adminTranslationLanguages(storeSettings?.languageConfig);

  const [activeLang, setActiveLang] = useState("bn");
  const [drafts, setDrafts] = useState<Drafts>({});
  const [edited, setEdited] = useState<Record<string, boolean>>({});
  const [isSaving, setIsSaving] = useState(false);

  // Seed drafts from the stored store-setting overrides so the panel opens
  // pre-filled. Languages the admin is actively editing are never clobbered.
  useEffect(() => {
    const rawTranslations = (storeSettings as { translations?: unknown } | null)?.translations;
    if (!rawTranslations) return;
    try {
      const stored = typeof rawTranslations === "string" ? JSON.parse(rawTranslations) : rawTranslations;
      if (!stored || typeof stored !== "object") return;
      setDrafts((prev) => {
        const next = { ...prev };
        Object.entries(stored as Record<string, unknown>).forEach(([lang, entry]) => {
          if (edited[lang] || next[lang]) return;
          if (!entry || typeof entry !== "object") return;
          const e = entry as Record<string, unknown>;
          const seeded: Record<string, string> = {};
          PAGE_MODEL_CONFIG[model].fields.forEach((field) => {
            if (typeof e[field] === "string") seeded[field] = e[field] as string;
          });
          next[lang] = seeded;
        });
        return next;
      });
    } catch {
      // Malformed stored translations — the panel just starts empty.
    }
  }, [storeSettings, edited, model]);

  if (!open) return null;

  const activeDraft = drafts[activeLang] || {};

  const updateField = (lang: string, field: string, value: string) => {
    setDrafts((prev) => ({ ...prev, [lang]: { ...prev[lang], [field]: value } }));
    setEdited((prev) => ({ ...prev, [lang]: true }));
  };

  const sectionRows = sectionField
    ? parseSectionDraft(activeDraft[sectionField], baseSections.length)
    : [];

  const updateSectionRow = (lang: string, idx: number, patch: { title?: string; body?: string }) => {
    if (!sectionField) return;
    const rows = parseSectionDraft(drafts[lang]?.[sectionField], baseSections.length);
    rows[idx] = { ...rows[idx], ...patch };
    updateField(lang, sectionField, JSON.stringify(rows));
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
      config.fields.forEach((field) => {
        const value = drafts[lang]?.[field];
        if (typeof value === "string") values[field] = value;
      });
      try {
        const res = await fetch("/api/admin/translations", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model, id: "store-config-default", language: lang, values }),
        });
        if (!res.ok) failures += 1;
      } catch {
        failures += 1;
      }
    }

    if (failures === 0) {
      setEdited({});
      showToast(`Page translations saved for ${editedLangs.length} language(s).`, "success");
    } else {
      showToast(`${failures} language(s) failed to save. Re-open translations and save again.`, "error");
    }
    setIsSaving(false);
  };

  const inputClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-light";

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
        <span className="font-serif text-sm text-[var(--text)]">Page Content Translations</span>
        <span className="text-[7.5px] uppercase tracking-wider text-[var(--muted)]">
          Empty fields fall back to the English base
        </span>
      </div>

      <div className="flex gap-1.5 flex-wrap">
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

      {config.fields
        .filter((field) => field !== sectionField)
        .map((field) => {
          const isRtl = languages.find((l) => l.code === activeLang)?.dir === "rtl";
          const baseValue = baseTexts[field];
          return (
            <div key={field}>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                {config.labels[field] || field} <span className="normal-case text-[var(--muted)]">({activeLang})</span>
              </label>
              {MULTILINE_FIELDS.has(field) ? (
                <textarea
                  rows={4}
                  dir={isRtl ? "rtl" : "ltr"}
                  value={activeDraft[field] ?? ""}
                  onChange={(e) => updateField(activeLang, field, e.target.value)}
                  placeholder={typeof baseValue === "string" ? baseValue : ""}
                  className={inputClass}
                />
              ) : (
                <input
                  type="text"
                  dir={isRtl ? "rtl" : "ltr"}
                  value={activeDraft[field] ?? ""}
                  onChange={(e) => updateField(activeLang, field, e.target.value)}
                  placeholder={typeof baseValue === "string" ? baseValue : ""}
                  className={inputClass}
                />
              )}
            </div>
          );
        })}

      {sectionField && baseSections.length > 0 && (
        <div className="space-y-3 border border-[var(--border)] rounded-xl p-3">
          <span className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold">
            {config.labels[sectionField]} <span className="normal-case text-[var(--muted)]">({activeLang})</span>
          </span>
          {sectionRows.map((row, idx) => {
            const isRtl = languages.find((l) => l.code === activeLang)?.dir === "rtl";
            return (
              <div key={idx} className="space-y-1.5 border-b border-[var(--border)]/40 pb-2 last:border-0 last:pb-0">
                <span className="block text-[7.5px] font-mono text-[var(--gold)] font-bold">#{idx + 1}</span>
                <input
                  type="text"
                  dir={isRtl ? "rtl" : "ltr"}
                  value={row.title}
                  onChange={(e) => updateSectionRow(activeLang, idx, { title: e.target.value })}
                  placeholder={baseSections[idx]?.title || ""}
                  className={inputClass}
                />
                <textarea
                  rows={3}
                  dir={isRtl ? "rtl" : "ltr"}
                  value={row.body}
                  onChange={(e) => updateSectionRow(activeLang, idx, { body: e.target.value })}
                  placeholder={baseSections[idx]?.body || ""}
                  className={inputClass}
                />
              </div>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={() => void handleSaveTranslations()}
        disabled={isSaving}
        className="px-5 py-2.5 bg-[var(--gold)] text-black hover:bg-white text-[9px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95 flex items-center gap-1.5"
      >
        <Save size={12} /> {isSaving ? "Saving Translations..." : "Save Translations"}
      </button>
    </div>
  );
}
