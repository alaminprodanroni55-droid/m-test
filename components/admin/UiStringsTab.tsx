// components/admin/UiStringsTab.tsx
//
// "UI Strings" dashboard tab: every static label rendered from the bundled
// locale dictionaries (locales/*.json) is editable here per language, without
// touching code. Overrides are stored in StoreSetting.uiStringOverrides and
// resolve ahead of the dictionary on both server and client, so the
// storefront copy updates everywhere at once. Clearing a field restores the
// bundled dictionary default.

"use client";

import { useEffect, useMemo, useState } from "react";
import { Save, Search, RotateCcw, Languages } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { sanitizeCustomLanguages } from "@/lib/custom-languages";

interface UiStringsResponse {
  strings: Record<string, string>;
  overrides: Record<string, Record<string, string>>;
}

interface EditableLanguage {
  code: string;
  label: string;
  dir: "ltr" | "rtl";
}

const inputClass =
  "w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-light focus:outline-none focus:border-[var(--gold)]/60 transition-colors";
const labelClass =
  "block text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] mb-1";

export default function UiStringsTab() {
  const { showToast, showConfirm } = useFeedback();
  const storeSettings = useOptionalStoreSettings();

  const [strings, setStrings] = useState<Record<string, string> | null>(null);
  const [overrides, setOverrides] = useState<Record<string, Record<string, string>>>({});
  const [dirty, setDirty] = useState<Record<string, string>>({});
  const [activeLang, setActiveLang] = useState("bn");
  const [section, setSection] = useState("");
  const [query, setQuery] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  const editableLanguages = useMemo<EditableLanguage[]>(() => {
    const base: EditableLanguage[] = [
      { code: "en", label: "English", dir: "ltr" },
      { code: "bn", label: "Bangla", dir: "ltr" },
      { code: "ar", label: "Arabic", dir: "rtl" },
    ];
    const custom = sanitizeCustomLanguages(
      (storeSettings?.languageConfig as { customLanguages?: unknown } | null)?.customLanguages
    ).map((c) => ({ code: c.code, label: c.label + " (custom)", dir: c.dir }));
    return [...base, ...custom];
  }, [storeSettings]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/admin/ui-strings");
        if (!res.ok) throw new Error();
        const data = (await res.json()) as UiStringsResponse;
        if (cancelled) return;
        setStrings(data.strings);
        setOverrides(data.overrides || {});
      } catch {
        if (!cancelled) showToast("Could not load UI strings.", "error");
      } finally {
        if (!cancelled) setIsInitialLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sections = useMemo<string[]>(() => {
    if (!strings) return [];
    const names = new Set<string>();
    for (const key of Object.keys(strings)) {
      names.add(key.split(".")[0]);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [strings]);

  const activeSection = section || sections[0] || "";

  const rows = useMemo(() => {
    if (!strings) return [];
    const q = query.trim().toLowerCase();
    return Object.entries(strings)
      .filter(([key, value]) => {
        if (activeSection && !key.startsWith(activeSection + ".")) return false;
        if (!q) return true;
        return (
          key.toLowerCase().includes(q) ||
          value.toLowerCase().includes(q) ||
          (overrides[activeLang]?.[key] || "").toLowerCase().includes(q)
        );
      })
      .map(([key, value]) => ({
        key,
        en: value,
        override: dirty[key] !== undefined ? dirty[key] : overrides[activeLang]?.[key] || "",
        isOverridden:
          dirty[key] !== undefined
            ? dirty[key].trim().length > 0
            : Boolean(overrides[activeLang]?.[key]?.trim()),
      }));
  }, [strings, activeSection, query, overrides, activeLang, dirty]);

  const activeDir = editableLanguages.find((l) => l.code === activeLang)?.dir || "ltr";

  const setEntry = (key: string, value: string) => {
    setDirty((prev) => ({ ...prev, [key]: value }));
  };

  // Switching language drops this language's unsaved edits; when any exist,
  // the admin confirms first so a stray click cannot wipe a batch of work.
  const handleLanguageSwitch = (code: string) => {
    if (code === activeLang) return;
    const dirtyCount = Object.keys(dirty).length;
    const discard = () => {
      setActiveLang(code);
      setDirty({});
    };
    if (dirtyCount === 0) {
      discard();
      return;
    }
    showConfirm({
      title: "Discard unsaved changes?",
      message: `You have ${dirtyCount} unsaved edit${dirtyCount === 1 ? "" : "s"} for ${activeLang.toUpperCase()}. Switching language will discard them.`,
      onConfirm: discard,
    });
  };

  const revertEntry = (key: string) => {
    setDirty((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSave = async () => {
    const entries = Object.fromEntries(
      Object.entries(dirty).map(([key, value]) => [key, value.trim() ? value : null])
    );
    if (Object.keys(entries).length === 0) {
      showToast("No changes to save.", "info");
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/ui-strings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: activeLang, entries }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Save failed.");
      }
      const data = (await res.json()) as UiStringsResponse;
      setOverrides(data.overrides || {});
      setDirty({});
      showToast("UI strings saved. The storefront updates on next load.", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Save failed.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-2 bg-[var(--gold)]/5 border border-[var(--gold)]/20 rounded-xl p-3.5">
        <Languages size={14} className="text-[var(--gold)] shrink-0 mt-0.5" />
        <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed">
          Every fixed label on the storefront (menus, buttons, checkout, account pages, and
          more) is editable here in any storefront language — no code changes needed. Leave a
          field empty to keep the built-in default. Admin-editable page content lives in the
          <span className="text-[var(--gold)] font-semibold"> Page Manager </span>
          and each section&apos;s own manager tab instead.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5">
          {editableLanguages.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleLanguageSwitch(lang.code)}
              className={
                "px-4 py-2 text-[10px] font-bold uppercase tracking-wider rounded-xl border transition-all cursor-pointer " +
                (activeLang === lang.code
                  ? "bg-[var(--gold)] text-black border-[var(--gold)]"
                  : "bg-[var(--bg)] text-[var(--muted)] border-[var(--border)] hover:border-[var(--gold)]/40 hover:text-[var(--gold)]")
              }
            >
              {lang.label}
              {overrides[lang.code] && Object.keys(overrides[lang.code]).length > 0 && (
                <span className="ml-1.5 opacity-70">
                  ({Object.keys(overrides[lang.code]).length})
                </span>
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="ml-auto px-5 py-2.5 bg-[var(--gold)] text-black text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-95 shadow-sm flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isSaving ? (
            "Saving…"
          ) : (
            <>
              <Save size={13} /> Save {Object.keys(dirty).length > 0 ? Object.keys(dirty).length : ""} Change{Object.keys(dirty).length === 1 ? "" : "s"}
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4">
        <div>
          <label className={labelClass}>Section</label>
          <select
            value={activeSection}
            onChange={(e) => setSection(e.target.value)}
            className={inputClass + " cursor-pointer"}
          >
            {sections.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className="relative">
          <label className={labelClass}>Search key or text</label>
          <Search
            size={13}
            className="absolute left-3 bottom-2.5 text-[var(--muted)] pointer-events-none"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. hero, checkout, Add to Cart…"
            className={inputClass + " pl-8"}
          />
        </div>
      </div>

      {isInitialLoading ? (
        <p className="text-[11px] text-[var(--muted)] font-light italic py-6 text-center">
          Loading UI strings…
        </p>
      ) : rows.length === 0 ? (
        <p className="text-[11px] text-[var(--muted)] font-light italic py-6 text-center">
          No strings match this search.
        </p>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <div
              key={row.key}
              className={
                "bg-[var(--bg)] border rounded-2xl p-4 " +
                (row.isOverridden ? "border-[var(--gold)]/40" : "border-[var(--border)]")
              }
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold truncate">
                  {row.key}
                </span>
                {row.isOverridden && (
                  <span className="text-[8px] font-bold uppercase tracking-wider text-[var(--gold)] shrink-0">
                    Overridden
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[var(--muted)] font-light mb-2.5 leading-relaxed">
                {row.en}
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={row.override}
                  onChange={(e) => setEntry(row.key, e.target.value)}
                  dir={activeDir}
                  maxLength={1000}
                  placeholder="Built-in default"
                  className={inputClass}
                />
                {dirty[row.key] !== undefined && (
                  <button
                    type="button"
                    onClick={() => revertEntry(row.key)}
                    title="Revert this edit"
                    className="p-2 rounded-xl border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 cursor-pointer transition-all shrink-0"
                  >
                    <RotateCcw size={12} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
