// components/admin/settings/LanguageSection.tsx
// Settings accordion block: storefront language management. Buyers choose
// which of the bundled locales (English, Bengali, Arabic) are offered to
// visitors and which one is the default — and can register brand-new custom
// languages (code, label, flag, direction) without touching code. Custom
// languages inherit the English UI strings until dedicated locale strings
// exist; per-content translations stay manageable in the Content
// Translations tab.

"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import SettingsSection from "./SettingsSection";
import { LANGUAGES } from "@/context/LanguageContext";
import type { LanguageCode } from "@/context/LanguageContext";
import type { CustomLanguageConfig } from "@/lib/custom-languages";

interface LanguageSectionProps {
  open: boolean;
  onToggle: () => void;
  enabledLanguages: string[];
  setEnabledLanguages: (langs: string[]) => void;
  defaultLanguage: string;
  setDefaultLanguage: (lang: string) => void;
  customLanguages: CustomLanguageConfig[];
  addCustomLanguage: (
    code: string,
    label: string,
    flag: string,
    dir: string
  ) => { ok: boolean; error?: string };
  removeCustomLanguage: (code: string) => { ok: boolean; error?: string };
}

const inputClass =
  "w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]";

export default function LanguageSection({
  open,
  onToggle,
  enabledLanguages,
  setEnabledLanguages,
  defaultLanguage,
  setDefaultLanguage,
  customLanguages,
  addCustomLanguage,
  removeCustomLanguage,
}: LanguageSectionProps) {
  const [newCode, setNewCode] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newFlag, setNewFlag] = useState("");
  const [newDir, setNewDir] = useState<"ltr" | "rtl">("ltr");
  const [actionError, setActionError] = useState("");

  // Bundled locales plus the buyer's custom languages form one registry.
  const allLanguages = [
    ...LANGUAGES,
    ...customLanguages.map((c) => ({
      code: c.code as LanguageCode,
      label: c.label,
      flag: c.flag,
      dir: c.dir,
    })),
  ];

  const toggleLanguage = (code: string) => {
    if (enabledLanguages.includes(code)) {
      if (enabledLanguages.length === 1) return;
      const next = enabledLanguages.filter((l) => l !== code);
      setEnabledLanguages(next);
      if (defaultLanguage === code) setDefaultLanguage(next[0]);
    } else {
      setEnabledLanguages([...enabledLanguages, code]);
    }
  };

  const handleAdd = () => {
    setActionError("");
    const result = addCustomLanguage(newCode, newLabel, newFlag, newDir);
    if (!result.ok) {
      setActionError(result.error || "Could not add this language.");
      return;
    }
    setNewCode("");
    setNewLabel("");
    setNewFlag("");
    setNewDir("ltr");
  };

  const handleRemove = (code: string) => {
    setActionError("");
    const result = removeCustomLanguage(code);
    if (!result.ok) setActionError(result.error || "Could not remove this language.");
  };

  return (
    <SettingsSection
      n={3}
      tag="Localisation"
      title="Languages & Default Locale"
      open={open}
      onToggle={onToggle}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {allLanguages.map((lang) => (
          <div
            key={lang.code}
            className="p-3 bg-[var(--bg)] border border-[var(--border)] rounded-xl flex justify-between items-center"
          >
            <div>
              <span className="text-xs font-bold text-[var(--text)] block">
                {lang.flag} {lang.label}
              </span>
              <span className="text-[8px] text-[var(--muted)]">
                {lang.code} · {lang.dir.toUpperCase()}
              </span>
            </div>
            <input
              type="checkbox"
              checked={enabledLanguages.includes(lang.code)}
              onChange={() => toggleLanguage(lang.code)}
              className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
            />
          </div>
        ))}
      </div>

      <div>
        <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
          Default Language (for first-time visitors)
        </label>
        <select
          value={defaultLanguage}
          onChange={(e) => setDefaultLanguage(e.target.value)}
          className="w-full sm:w-64 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
        >
          {allLanguages
            .filter((l) => enabledLanguages.includes(l.code))
            .map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.flag} {lang.label}
              </option>
            ))}
        </select>
        <p className="text-[9px] text-[var(--muted)] mt-2">
          Disabled languages are hidden from the storefront language switcher immediately after saving.
        </p>
      </div>

      {/* Custom language manager */}
      <div className="p-4 border border-[var(--border)] rounded-2xl bg-[var(--bg)]/20">
        <h4 className="text-[10px] uppercase tracking-widest text-[var(--gold)] font-bold">
          Add a New Language
        </h4>
        <p className="text-[9px] text-[var(--muted)] font-light mt-0.5 mb-3 leading-relaxed">
          Register any language with its own code, name, flag and text direction. New languages inherit
          the English UI strings until dedicated locale strings are provided; storefront content
          (products, posts, slides) can be translated per-language from the Content Translations tab.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value.toLowerCase())}
            placeholder="Code (es)"
            maxLength={8}
            className={inputClass + " font-mono"}
          />
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Name (Español)"
            maxLength={40}
            className={inputClass}
          />
          <input
            type="text"
            value={newFlag}
            onChange={(e) => setNewFlag(e.target.value)}
            placeholder="Flag (🇪🇸)"
            maxLength={4}
            className={inputClass}
          />
          <select
            value={newDir}
            onChange={(e) => setNewDir(e.target.value as "ltr" | "rtl")}
            className={inputClass}
          >
            <option value="ltr">LTR</option>
            <option value="rtl">RTL</option>
          </select>
          <button
            type="button"
            onClick={handleAdd}
            disabled={!newCode.trim() || !newLabel.trim()}
            className="h-[38px] px-3 inline-flex items-center justify-center gap-1.5 bg-[var(--gold)] text-black text-[9px] uppercase tracking-widest font-bold rounded-lg hover:opacity-85 transition-opacity cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Plus size={13} /> Add
          </button>
        </div>

        {actionError && (
          <p className="mt-2 text-[10px] text-red-500 font-semibold">{actionError}</p>
        )}

        {customLanguages.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {customLanguages.map((lang) => (
              <span
                key={lang.code}
                className="inline-flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-full border border-[var(--border)] text-[10px] font-bold text-[var(--text)]"
              >
                {lang.flag} {lang.label} ({lang.code} · {lang.dir.toUpperCase()})
                <button
                  type="button"
                  onClick={() => handleRemove(lang.code)}
                  className="p-1 rounded-full text-red-500 hover:bg-red-500/10 cursor-pointer transition-colors"
                  title={`Remove ${lang.label}`}
                >
                  <Trash2 size={11} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </SettingsSection>
  );
}
