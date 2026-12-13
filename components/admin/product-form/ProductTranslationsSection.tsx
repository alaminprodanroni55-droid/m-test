// components/admin/product-form/ProductTranslationsSection.tsx
"use client";

import React, { useEffect, useMemo } from "react";
import { X, Globe } from "lucide-react";
import { useProductFormStore, buildTranslationDraft, type ProductTranslationDraft } from "@/stores/useProductFormStore";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { adminTranslationLanguages } from "@/lib/custom-languages";
import type { CustomLanguageConfig } from "@/lib/custom-languages";

const SIMPLE_FIELD_LABELS: Array<{ key: string; label: string; multiline?: boolean }> = [
  { key: "title", label: "Product Title" },
  { key: "details", label: "Short Description / Summary", multiline: true },
  { key: "care", label: "Care / Craft Quote", multiline: true },
  { key: "category", label: "Category" },
  { key: "badgeText", label: "Promotional Card Badge" },
  { key: "mamTitle", label: "Complete-the-Look Title" },
  { key: "mamQuote", label: "Complete-the-Look Designer Note" },
];

const BLOCK_TYPE_LABELS: Record<string, string> = {
  title: "Title",
  paragraph: "Paragraph",
  bullet: "Bullet",
  warning: "Warning",
  image: "Image (shared)",
  video: "Video (shared)",
};

// Inline Content Translations panel for the product form: one editor per
// translatable field, grouped like the form sections, with a language tab
// strip (bn / ar plus the store's custom languages). Drafts are seeded from
// the base product so every editor mirrors the base structure; structured
// overrides serialize back index-aligned with the base arrays.
export default function ProductTranslationsSection() {
  const form = useProductFormStore();
  const storeSettings = useOptionalStoreSettings();

  const languages = useMemo(
    () => adminTranslationLanguages(storeSettings?.languageConfig),
    [storeSettings?.languageConfig]
  );
  const activeLang = form.translationsActiveLang || languages[0]?.code || "bn";
  const draft: ProductTranslationDraft | undefined = form.productTranslations[activeLang];

  // Custom languages have no stored row yet — seed their draft from the base
  // product the first time the admin opens their tab.
  useEffect(() => {
    if (!form.editingProduct) return;
    if (!languages.some((l) => l.code === activeLang)) return;
    if (form.productTranslations[activeLang]) return;
    form.ensureTranslationDraft(activeLang, buildTranslationDraft(form.editingProduct, activeLang));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLang, form.editingProduct, languages]);

  // A per-field launcher scrolled the panel open — bring the requested field
  // into view and focus its input for the active language.
  useEffect(() => {
    if (!form.translationsFocusField) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`tr-${activeLang}-${form.translationsFocusField}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        (el as HTMLInputElement | HTMLTextAreaElement).focus?.();
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [form.translationsFocusField, activeLang, draft]);

  const editedLangs = form.translationsEdited;
  const base = form.editingProduct;
  const inputId = (key: string) => `tr-${activeLang}-${key}`;
  const isRtl = languages.find((l) => l.code === activeLang)?.dir === "rtl";

  if (!draft) {
    return (
      <div className="border border-[var(--border)] rounded-2xl p-4 bg-[var(--bg)]/30 text-[10px] text-[var(--muted)]">
        Preparing translations…
      </div>
    );
  }

  return (
    <div className="border-2 border-[var(--gold)]/40 rounded-3xl bg-[var(--bg)]/40 p-5 space-y-4 relative shadow-xl">
      <button
        type="button"
        onClick={() => form.closeTranslationsPanel()}
        className="absolute top-3 right-3 text-[var(--muted)] hover:text-white cursor-pointer"
        title="Close translations panel"
      >
        <X size={15} />
      </button>

      <div className="flex items-center gap-2 pr-8">
        <Globe size={14} className="text-[var(--gold)]" />
        <span className="font-serif text-sm text-[var(--text)]">Content Translations</span>
        <span className="text-[7.5px] uppercase tracking-wider text-[var(--muted)]">
          Empty fields fall back to the English base
        </span>
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {languages.map((lang: CustomLanguageConfig) => (
          <button
            key={lang.code}
            type="button"
            onClick={() => form.setTranslationsActiveLang(lang.code)}
            className={`px-2.5 py-1 rounded-lg text-[8.5px] font-bold uppercase tracking-wider border transition-all cursor-pointer flex items-center gap-1 ${
              activeLang === lang.code
                ? "bg-[var(--gold)] text-black border-[var(--gold)]"
                : "bg-[var(--bg)] text-[var(--muted)] border-[var(--border)] hover:border-[var(--gold)]"
            }`}
          >
            <span>{lang.flag}</span>
            <span>{lang.label}</span>
            {editedLangs[lang.code] && <span className="text-[6.5px] bg-green-500/20 text-green-600 rounded px-0.5">edit</span>}
          </button>
        ))}
      </div>

      {/* Simple text fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {SIMPLE_FIELD_LABELS.map((f) => {
          const baseValue =
            f.key === "title" ? base?.title :
            f.key === "details" ? base?.details :
            f.key === "care" ? base?.care :
            f.key === "category" ? base?.category :
            f.key === "badgeText" ? base?.badgeText : "";
          return (
            <div key={f.key} className={f.multiline ? "md:col-span-2" : ""}>
              <label className="block text-[7px] uppercase tracking-wider text-[var(--gold)] font-bold mb-0.5">
                {f.label} <span className="text-[var(--muted)] normal-case">({activeLang})</span>
              </label>
              {f.multiline ? (
                <textarea
                  id={inputId(f.key)}
                  dir={isRtl ? "rtl" : "ltr"}
                  rows={2}
                  value={draft.simple[f.key] || ""}
                  onChange={(e) => form.setTranslationSimple(activeLang, f.key, e.target.value)}
                  placeholder={baseValue || `Base: ${baseValue || "—"}`}
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none"
                />
              ) : (
                <input
                  id={inputId(f.key)}
                  dir={isRtl ? "rtl" : "ltr"}
                  type="text"
                  value={draft.simple[f.key] || ""}
                  onChange={(e) => form.setTranslationSimple(activeLang, f.key, e.target.value)}
                  placeholder={baseValue || `Base: ${baseValue || "—"}`}
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Premium specs blocks */}
      {draft.richDetails.length > 0 && (
        <div id={inputId("richDetails")} className="border border-[var(--border)]/60 rounded-xl p-3 space-y-2">
          <span className="text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold block">
            Premium Specs Layout Blocks ({draft.richDetails.length}) — media stays shared
          </span>
          {draft.richDetails.map((block, bIdx) => (
            <div key={bIdx} className="bg-[var(--card-bg)]/60 border border-[var(--border)]/50 rounded-lg p-2 space-y-1">
              <span className="text-[7px] font-bold uppercase tracking-wider text-[var(--muted)]">
                {bIdx + 1}. {BLOCK_TYPE_LABELS[block.type] || block.type}
              </span>
              {block.type === "bullet" ? (
                <div className="space-y-1">
                  {(block.bullets || []).map((bullet, bulletIdx) => (
                    <input
                      key={bulletIdx}
                      id={inputId(`block-${bIdx}-bullet-${bulletIdx}`)}
                      dir={isRtl ? "rtl" : "ltr"}
                      type="text"
                      value={bullet}
                      onChange={(e) =>
                        form.updateTranslatedBlock(activeLang, bIdx, {
                          bullets: (block.bullets || []).map((x, j) => (j === bulletIdx ? e.target.value : x)),
                        })
                      }
                      className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-0.5 text-[9.5px] text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                    />
                  ))}
                </div>
              ) : block.type === "image" || block.type === "video" ? (
                <p className="text-[8px] text-[var(--muted)] italic">Media URL is shared across languages.</p>
              ) : (
                <textarea
                  id={inputId(`block-${bIdx}`)}
                  dir={isRtl ? "rtl" : "ltr"}
                  rows={2}
                  value={block.content}
                  onChange={(e) => form.updateTranslatedBlock(activeLang, bIdx, { content: e.target.value })}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-1 text-[9.5px] text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none"
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Dynamic tabs */}
      {draft.tabs.length > 0 && (
        <div id={inputId("tabs")} className="border border-[var(--border)]/60 rounded-xl p-3 space-y-2">
          <span className="text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold block">
            Additional Dynamic Tabs ({draft.tabs.length})
          </span>
          {draft.tabs.map((tab, tIdx) => (
            <div key={tIdx} className="bg-[var(--card-bg)]/60 border border-[var(--border)]/50 rounded-lg p-2 space-y-1">
              <input
                id={inputId(`tab-${tIdx}`)}
                dir={isRtl ? "rtl" : "ltr"}
                type="text"
                value={tab.title}
                onChange={(e) => form.updateTranslatedTab(activeLang, tIdx, { title: e.target.value })}
                placeholder="Tab title"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-0.5 text-[9.5px] font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
              />
              <textarea
                dir={isRtl ? "rtl" : "ltr"}
                rows={2}
                value={tab.content}
                onChange={(e) => form.updateTranslatedTab(activeLang, tIdx, { content: e.target.value })}
                placeholder="Tab description"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-1 text-[9.5px] text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none"
              />
            </div>
          ))}
        </div>
      )}

      {/* Trust badges */}
      {draft.badges.length > 0 && (
        <div id={inputId("badges")} className="border border-[var(--border)]/60 rounded-xl p-3 space-y-2">
          <span className="text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold block">
            Product-Specific Trust Badges ({draft.badges.length}) — icons/logos stay shared
          </span>
          {draft.badges.map((badge, badgeIdx) => (
            <div key={badgeIdx} className="bg-[var(--card-bg)]/60 border border-[var(--border)]/50 rounded-lg p-2 grid grid-cols-2 gap-1.5">
              <input
                id={inputId(`badge-${badgeIdx}`)}
                dir={isRtl ? "rtl" : "ltr"}
                type="text"
                value={badge.label}
                onChange={(e) => form.updateTranslatedBadge(activeLang, badgeIdx, { label: e.target.value })}
                placeholder="Badge headline"
                className="bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-0.5 text-[9.5px] text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
              />
              <input
                dir={isRtl ? "rtl" : "ltr"}
                type="text"
                value={badge.description}
                onChange={(e) => form.updateTranslatedBadge(activeLang, badgeIdx, { description: e.target.value })}
                placeholder="Subtitle"
                className="bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-0.5 text-[9.5px] text-[var(--muted)] focus:outline-none focus:border-[var(--gold)]"
              />
            </div>
          ))}
        </div>
      )}

      {/* Digital passport */}
      {base?.passportConfig && (
        <div id={inputId("passport")} className="border border-[var(--border)]/60 rounded-xl p-3 space-y-1.5">
          <span className="text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold block">
            Digital Passport Provenance
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {([
              ["manufacturingDate", "Mfg Date"],
              ["factoryLocation", "Atelier Location"],
              ["masterArtisan", "Master Artisan"],
              ["certificationCode", "Cert Code"],
            ] as Array<[keyof ProductTranslationDraft["passport"], string]>).map(([key, label]) => (
              <div key={key}>
                <label className="block text-[6.5px] uppercase font-bold text-[var(--muted)] mb-0.5">{label}</label>
                <input
                  id={inputId(`passport-${key}`)}
                  dir={isRtl ? "rtl" : "ltr"}
                  type="text"
                  value={draft.passport[key]}
                  onChange={(e) => form.updateTranslatedPassport(activeLang, { [key]: e.target.value })}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-0.5 text-[9.5px] text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sourcing stages */}
      {draft.sourcing.length > 0 && (
        <div id={inputId("sourcing")} className="border border-[var(--border)]/60 rounded-xl p-3 space-y-2">
          <span className="text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold block">
            Heritage GPS Sourcing Stages ({draft.sourcing.length}) — coordinates stay shared
          </span>
          {draft.sourcing.map((stage, sIdx) => (
            <div key={sIdx} className="bg-[var(--card-bg)]/60 border border-[var(--border)]/50 rounded-lg p-2 space-y-1">
              <span className="text-[7px] font-bold uppercase tracking-wider text-[var(--muted)]">Stage {sIdx + 1}</span>
              <input
                id={inputId(sIdx === 0 ? "sourcing" : `stage-${sIdx}`)}
                dir={isRtl ? "rtl" : "ltr"}
                type="text"
                value={stage.phase}
                onChange={(e) => form.updateTranslatedStage(activeLang, sIdx, { phase: e.target.value })}
                placeholder="Phase"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-0.5 text-[9.5px] font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  dir={isRtl ? "rtl" : "ltr"}
                  type="text"
                  value={stage.location}
                  onChange={(e) => form.updateTranslatedStage(activeLang, sIdx, { location: e.target.value })}
                  placeholder="Location"
                  className="bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-0.5 text-[9.5px] text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                />
                <input
                  dir={isRtl ? "rtl" : "ltr"}
                  type="text"
                  value={stage.artisan}
                  onChange={(e) => form.updateTranslatedStage(activeLang, sIdx, { artisan: e.target.value })}
                  placeholder="Artisan / Guild"
                  className="bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-0.5 text-[9.5px] text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                />
                <input
                  dir={isRtl ? "rtl" : "ltr"}
                  type="text"
                  value={stage.carbonOffset}
                  onChange={(e) => form.updateTranslatedStage(activeLang, sIdx, { carbonOffset: e.target.value })}
                  placeholder="Carbon / Eco Claim"
                  className="bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-0.5 text-[9.5px] text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                />
                <input
                  dir={isRtl ? "rtl" : "ltr"}
                  type="text"
                  value={stage.details}
                  onChange={(e) => form.updateTranslatedStage(activeLang, sIdx, { details: e.target.value })}
                  placeholder="Sourcing description"
                  className="bg-[var(--bg)] border border-[var(--border)] rounded px-2 py-0.5 text-[9.5px] text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
