// components/admin/HeroSlideTranslationsPanel.tsx
// Inline Content Translations panel for a single hero banner: per-language
// overrides for the slide title, subtitle, and button label. Empty fields
// fall back to the English base stored on the slide row. Owns its drafts and
// save flow; the save targets the slide row (model "heroSlide").

"use client";

import React, { useEffect, useState } from "react";
import { X, Globe, Save } from "lucide-react";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import { adminTranslationLanguages } from "@/lib/custom-languages";
import type { CustomLanguageConfig } from "@/lib/custom-languages";
import { TRANSLATABLE_FIELDS } from "@/lib/i18n-content";
import type { AdminHeroSlide } from "@/types/admin";

const HERO_SLIDE_FIELDS = TRANSLATABLE_FIELDS.heroSlide;

type HeroSlideField = (typeof HERO_SLIDE_FIELDS)[number];

const FIELD_LABELS: Record<HeroSlideField, string> = {
  title: "Slide Title",
  subtitle: "Slide Subtitle / Badge",
  ctaText: "Button Label Text",
};

type SlideDrafts = Record<string, Record<string, Partial<Record<HeroSlideField, string>>>>;

export default function HeroSlideTranslationsPanel({
  open,
  slide,
  onClose,
}: {
  open: boolean;
  slide: AdminHeroSlide | null;
  onClose: () => void;
}) {
  const storeSettings = useOptionalStoreSettings();
  const { showToast } = useFeedback();

  const [activeLang, setActiveLang] = useState("bn");
  const [drafts, setDrafts] = useState<SlideDrafts>({});
  const [edited, setEdited] = useState<Record<string, boolean>>({});
  const [isSaving, setIsSaving] = useState(false);

  const languages = adminTranslationLanguages(storeSettings?.languageConfig);

  // Seed drafts from the slide's stored overrides whenever the edited slide
  // changes. Languages the admin is actively editing are never clobbered.
  useEffect(() => {
    if (!slide) return;
    const rawTranslations = (slide as { translations?: unknown }).translations;
    if (!rawTranslations) return;
    try {
      const stored = typeof rawTranslations === "string" ? JSON.parse(rawTranslations) : rawTranslations;
      if (!stored || typeof stored !== "object") return;
      setDrafts((prev) => {
        const slideDrafts: Record<string, Partial<Record<HeroSlideField, string>>> = { ...(prev[slide.id] || {}) };
        Object.entries(stored as Record<string, unknown>).forEach(([lang, entry]) => {
          if (edited[lang] || slideDrafts[lang]) return;
          if (!entry || typeof entry !== "object") return;
          const e = entry as Record<string, unknown>;
          const seeded: Partial<Record<HeroSlideField, string>> = {};
          HERO_SLIDE_FIELDS.forEach((field) => {
            if (typeof e[field] === "string") seeded[field] = e[field] as string;
          });
          slideDrafts[lang] = seeded;
        });
        return { ...prev, [slide.id]: slideDrafts };
      });
    } catch {
      // Malformed stored translations — the panel just starts empty.
    }
  }, [slide, edited]);

  if (!open || !slide) return null;

  const activeDraft = drafts[slide.id]?.[activeLang] || {};

  const updateField = (lang: string, field: HeroSlideField, value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [slide.id]: { ...(prev[slide.id] || {}), [lang]: { ...(prev[slide.id]?.[lang] || {}), [field]: value } },
    }));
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
      HERO_SLIDE_FIELDS.forEach((field) => {
        const value = drafts[slide.id]?.[lang]?.[field];
        if (typeof value === "string") values[field] = value;
      });
      try {
        const res = await fetch("/api/admin/translations", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: "heroSlide", id: slide.id, language: lang, values }),
        });
        if (!res.ok) failures += 1;
      } catch {
        failures += 1;
      }
    }

    if (failures === 0) {
      setEdited({});
      showToast(`Hero banner translations saved for ${editedLangs.length} language(s).`, "success");
    } else {
      showToast(`${failures} language(s) failed to save. Re-open translations and save again.`, "error");
    }
    setIsSaving(false);
  };

  const inputClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-light";

  return (
    <div className="border-2 border-[var(--gold)]/40 rounded-2xl bg-[var(--bg)]/40 p-5 space-y-4 relative shadow-xl mt-4">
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
        <span className="font-serif text-sm text-[var(--text)]">
          Banner Translations — {slide.title.slice(0, 30)}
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

      {HERO_SLIDE_FIELDS.map((field) => {
        const isRtl = languages.find((l) => l.code === activeLang)?.dir === "rtl";
        const baseValue = (slide as unknown as Record<string, unknown>)[field];
        return (
          <div key={field}>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
              {FIELD_LABELS[field]} <span className="normal-case text-[var(--muted)]">({activeLang})</span>
            </label>
            <input
              type="text"
              dir={isRtl ? "rtl" : "ltr"}
              value={activeDraft[field] ?? ""}
              onChange={(e) => updateField(activeLang, field, e.target.value)}
              placeholder={typeof baseValue === "string" ? baseValue : ""}
              className={inputClass}
            />
          </div>
        );
      })}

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
