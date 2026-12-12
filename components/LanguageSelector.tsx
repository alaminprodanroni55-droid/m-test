// components/LanguageSelector.tsx
// This client component renders a dropdown language selector that allows users
// to switch between available languages. It displays the current language with
// its flag and name, and when opened, shows a list of all supported languages
// with their flags. The selected language is highlighted with a checkmark.
// The dropdown closes when clicking outside the component.

"use client";

import { useState, useRef, useEffect } from "react";
import type { LanguageCode } from "@/context/LanguageContext";
import { useTranslation, LANGUAGES } from "@/context/LanguageContext";
import { useProducts } from "@/context/ProductsContext";
import { sanitizeCustomLanguages } from "@/lib/custom-languages";
import { Globe, ChevronDown } from "lucide-react";

export function LanguageSelector() {
  const { language, setLanguage } = useTranslation();
  const { storeSettings } = useProducts();
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Full registry: bundled locales plus admin-defined custom languages.
  const customLanguages = sanitizeCustomLanguages(storeSettings?.languageConfig?.customLanguages);
  const registry = [
    ...LANGUAGES,
    ...customLanguages.map((c) => ({ code: c.code, label: c.label, flag: c.flag, dir: c.dir })),
  ];

  // Only languages the store admin enabled are offered. Falls back to the
  // full list when no language settings are configured yet.
  const enabledCodes = storeSettings?.languageConfig?.enabledLanguages;
  const availableLanguages =
    Array.isArray(enabledCodes) && enabledCodes.length > 0
      ? registry.filter((l) => enabledCodes.includes(l.code))
      : registry;

  // Get the current language object from the list of supported languages.
  const currentLang = availableLanguages.find((l) => l.code === language) || availableLanguages[0] || LANGUAGES[0];

  // Close the dropdown when clicking outside the component.
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close the dropdown on Escape so keyboard users can dismiss it.
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <div className="relative inline-block text-left" ref={ref}>
      {/* Toggle button showing the current language flag and code */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] hover:border-[var(--gold)] text-[10px] uppercase font-bold text-[var(--text)] bg-[var(--card-bg)] transition-all cursor-pointer active:scale-95"
      >
        <Globe size={12} className="text-[var(--gold)]" />
        <span>{currentLang.flag} {currentLang.code.toUpperCase()}</span>
        <ChevronDown size={10} className={`transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {/* Dropdown menu listing all available languages */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-32 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl shadow-2xl py-1 z-[999] animate-fadein">
          {availableLanguages.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => {
                setLanguage(lang.code as LanguageCode);
                setIsOpen(false);
              }}
              className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-[var(--gold)]/10 hover:text-[var(--gold)] transition-colors cursor-pointer ${
                language === lang.code ? "text-[var(--gold)] font-bold bg-[var(--gold)]/5" : "text-[var(--text)]"
              }`}
            >
              <span>{lang.flag} {lang.label}</span>
              {/* Show a checkmark next to the currently selected language */}
              {language === lang.code && <span className="text-[9px]">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
