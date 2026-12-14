// components/admin/NavConfigTab.tsx
// This client component provides an administrative interface for managing the
// header and mobile navigation menu, including top-level links and nested
// dropdown sub-menus. It allows admins to add, delete, reorder, and edit
// menu items and sub-items, with options to open links in new tabs.
// The configuration is persisted via the store settings API.

"use client";

/** Dynamic Navigation Menu & Dropdown Builder */

import { useState, useEffect, useRef } from "react";
import { Plus, Trash2, ArrowUp, ArrowDown, RotateCcw, Sparkles, Menu as MenuIcon, ExternalLink, CornerDownRight, Globe } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { isValidNavHref, sanitizeHeaderNav } from "@/lib/header-nav";
import type { NavLinkItem, NavSubLinkItem } from "@/lib/header-nav";
import NavTranslationsPanel from "./NavTranslationsPanel";
import type { NavTranslationDraft } from "./NavTranslationsPanel";

const DEFAULT_NAV_LINKS: NavLinkItem[] = [
  { id: "nav-1", label: "Our Story", href: "/about", openInNewTab: false },
  { id: "nav-2", label: "Journal", href: "/blog", openInNewTab: false },
  { id: "nav-3", label: "Contact Us", href: "/contact", openInNewTab: false },
  { id: "nav-4", label: "FAQs & Care", href: "/faq", openInNewTab: false },
];

export default function NavConfigTab() {
  const { showToast, showConfirm } = useFeedback();

  const storeSettings = useOptionalStoreSettings();
  const [navLinks, setNavLinks] = useState<NavLinkItem[]>(DEFAULT_NAV_LINKS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const savedSnapshotRef = useRef<string>("");

  const [translationsOpen, setTranslationsOpen] = useState(false);
  const [translationsActiveLang, setTranslationsActiveLang] = useState("bn");
  const [translationDrafts, setTranslationDrafts] = useState<Record<string, NavTranslationDraft>>({});
  const [translationsEdited, setTranslationsEdited] = useState<Record<string, boolean>>({});

  const updateTranslationNav = (lang: string, value: string) => {
    setTranslationDrafts((prev) => ({
      ...prev,
      [lang]: { ...prev[lang], headerNavConfig: value },
    }));
    setTranslationsEdited((prev) => ({ ...prev, [lang]: true }));
  };

  // Seed the translation drafts with stored overrides so the inline panel
  // opens pre-filled. Each language is seeded once — already-seeded drafts
  // and languages the admin is actively editing are never clobbered, even
  // when the shared settings row refreshes with stale translations.
  useEffect(() => {
    const rawTranslations = (storeSettings as { translations?: unknown } | null)?.translations;
    if (!rawTranslations) return;
    try {
      const stored = typeof rawTranslations === "string" ? JSON.parse(rawTranslations) : rawTranslations;
      if (!stored || typeof stored !== "object") return;
      setTranslationDrafts((prev) => {
        const next = { ...prev };
        Object.entries(stored as Record<string, unknown>).forEach(([lang, entry]) => {
          if (translationsEdited[lang] || next[lang]) return;
          if (!entry || typeof entry !== "object") return;
          const e = entry as Record<string, unknown>;
          if (typeof e.headerNavConfig === "string") next[lang] = { headerNavConfig: e.headerNavConfig };
        });
        return next;
      });
    } catch {
      // Malformed stored translations — the panel just starts empty.
    }
  }, [storeSettings, translationsEdited]);

  // Load existing navigation links from the database on mount. A failed load
  // is loud so the admin never mistakes the default draft for the saved config
  // and overwrites the real links.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch("/api/admin/settings");
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok || !data || typeof data !== "object") {
          showToast(data?.error || "Failed to load the navigation configuration.", "error");
          return;
        }
        if (data.headerNavConfig !== undefined && data.headerNavConfig !== null) {
          try {
            const parsed = typeof data.headerNavConfig === "string"
              ? JSON.parse(data.headerNavConfig)
              : data.headerNavConfig;
            if (Array.isArray(parsed)) {
              const sanitized = sanitizeHeaderNav(parsed);
              setNavLinks(sanitized.length > 0 ? sanitized : DEFAULT_NAV_LINKS);
              savedSnapshotRef.current = JSON.stringify(sanitized);
              return;
            }
          } catch (e) {
            console.warn("[NavConfigTab] Failed to parse headerNavConfig:", e);
          }
        }
        savedSnapshotRef.current = JSON.stringify(DEFAULT_NAV_LINKS);
      } catch {
        if (!cancelled) {
          showToast("Network connection error while loading the navigation configuration.", "error");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  const isDirty =
    !isLoading && savedSnapshotRef.current !== JSON.stringify(sanitizeHeaderNav(navLinks));

  // Adds a new top-level menu link.
  const handleAddLink = () => {
    const newId = `nav-${Date.now()}`;
    setNavLinks((prev) => [
      ...prev,
      { id: newId, label: "New Menu Link", href: "/shop", openInNewTab: false, children: [] },
    ]);
    showToast("New menu link added. Remember to save changes.", "info");
  };

  // Updates a specific field of a top-level menu link.
  const handleUpdateField = <K extends keyof NavLinkItem>(index: number, field: K, value: NavLinkItem[K]) => {
    setNavLinks((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  // Deletes a top-level menu link.
  const handleDeleteLink = (index: number) => {
    setNavLinks((prev) => prev.filter((_, idx) => idx !== index));
    showToast("Menu link removed.", "info");
  };

  // Moves a top-level link up or down in the ordering.
  const handleMove = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= navLinks.length) return;

    setNavLinks((prev) => {
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[targetIndex];
      updated[targetIndex] = temp;
      return updated;
    });
  };

  // ─── Sub-menu (child links) handlers ───

  // Adds a new sub-menu link under a given parent link.
  const handleAddSubLink = (parentIndex: number) => {
    const subId = `sub-${Date.now()}`;
    setNavLinks((prev) => {
      const updated = [...prev];
      const currentChildren = updated[parentIndex].children || [];
      updated[parentIndex] = {
        ...updated[parentIndex],
        children: [...currentChildren, { id: subId, label: "Sub Item", href: "/shop", openInNewTab: false }],
      };
      return updated;
    });
    showToast("Sub-menu link added.", "info");
  };

  // Updates a specific field of a sub-menu link.
  const handleUpdateSubField = <K extends keyof NavSubLinkItem>(
    parentIndex: number,
    subIndex: number,
    field: K,
    value: NavSubLinkItem[K]
  ) => {
    setNavLinks((prev) => {
      const updated = [...prev];
      const currentChildren = [...(updated[parentIndex].children || [])];
      currentChildren[subIndex] = { ...currentChildren[subIndex], [field]: value };
      updated[parentIndex] = { ...updated[parentIndex], children: currentChildren };
      return updated;
    });
  };

  // Deletes a sub-menu link.
  const handleDeleteSubLink = (parentIndex: number, subIndex: number) => {
    setNavLinks((prev) => {
      const updated = [...prev];
      const currentChildren = (updated[parentIndex].children || []).filter((_, idx) => idx !== subIndex);
      updated[parentIndex] = { ...updated[parentIndex], children: currentChildren };
      return updated;
    });
    showToast("Sub-menu link removed.", "info");
  };

  // Moves a sub-menu link up or down within its parent's children list.
  const handleMoveSubLink = (parentIndex: number, subIndex: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? subIndex - 1 : subIndex + 1;
    setNavLinks((prev) => {
      const updated = [...prev];
      const currentChildren = [...(updated[parentIndex].children || [])];
      if (targetIndex < 0 || targetIndex >= currentChildren.length) return prev;

      const temp = currentChildren[subIndex];
      currentChildren[subIndex] = currentChildren[targetIndex];
      currentChildren[targetIndex] = temp;
      updated[parentIndex] = { ...updated[parentIndex], children: currentChildren };
      return updated;
    });
  };

  // Resets the navigation to the default set of links after confirmation.
  const handleResetToDefault = () => {
    showConfirm({
      title: "Reset Navigation Menu",
      message: "Are you sure you want to restore the default navigation menu links?",
      onConfirm: () => {
        setNavLinks(DEFAULT_NAV_LINKS);
        showToast("Restored to default navigation links.", "info");
      },
    });
  };

  // Saves the current navigation configuration to the database. The draft is
  // validated first so the admin fixes problems instead of having links
  // silently dropped by the server-side sanitizer.
  const handleSaveNavConfig = async () => {
    const invalidLabels = navLinks.filter((item) => !item.label.trim()).length;
    const invalidHrefs = navLinks.filter((item) => !isValidNavHref(item.href)).length;
    if (invalidLabels > 0 || invalidHrefs > 0) {
      showToast(
        "Some menu links are invalid: every link needs a label and a URL starting with /, #, or https://.",
        "error"
      );
      return;
    }

    setIsSaving(true);
    try {
      const sanitized = sanitizeHeaderNav(navLinks);
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headerNavConfig: JSON.stringify(sanitized),
        }),
      });
      const data = await res.json().catch(() => null);

      if (res.ok) {
        savedSnapshotRef.current = JSON.stringify(sanitized);
        // Persist every language the admin actually edited through the
        // headerNav store-setting model. The endpoint merges per field, so
        // other settings sections' overrides are never wiped. A failed
        // language write never rolls the config save back.
        const editedLangs = Object.keys(translationDrafts).filter((lang) => translationsEdited[lang]);
        if (editedLangs.length === 0) {
          showToast("Header & Mobile navigation links saved to database!", "success");
        } else {
          let translationFailures = 0;
          for (const lang of editedLangs) {
            const values = translationDrafts[lang];
            if (typeof values.headerNavConfig !== "string" || !values.headerNavConfig.trim()) continue;
            try {
              const tRes = await fetch("/api/admin/translations", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  model: "headerNav",
                  id: "store-config-default",
                  language: lang,
                  values: { headerNavConfig: values.headerNavConfig },
                }),
              });
              if (!tRes.ok) translationFailures += 1;
            } catch {
              translationFailures += 1;
            }
          }
          if (translationFailures === 0) {
            setTranslationsEdited({});
            showToast(`Navigation links saved with ${editedLangs.length} translation language(s).`, "success");
          } else {
            showToast(`Navigation links saved, but ${translationFailures} translation language(s) failed. Re-open translations and save again.`, "error");
          }
        }
      } else {
        showToast(data?.error || data?.message || "Failed to save navigation settings.", "error");
      }
    } catch (_err) {
      showToast("Connection error with server.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm text-left animate-fadein font-sans select-none space-y-6">
      {/* Header section with title and action buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)]/40 pb-5">
        <div>
          <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5 flex items-center gap-1">
            <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
            10/10 Master Navigation Architect
          </span>
          <h3 className="font-serif text-lg text-[var(--text)] font-semibold flex items-center gap-2">
            <MenuIcon size={18} className="text-[var(--gold)]" />
            Header &amp; Mobile Navigation (With Sub-Menus)
          </h3>
          <p className="text-xs text-[var(--muted)] font-light mt-1">
            Customize header and mobile menu links, dropdown sub-menus, and new-tab options.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isDirty && (
            <span className="text-[10px] uppercase tracking-widest text-amber-600 font-bold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse" />
              Unsaved Changes
            </span>
          )}
          <button
            type="button"
            onClick={() => setTranslationsOpen((prev) => !prev)}
            className={`px-3.5 py-2 rounded-xl border font-bold uppercase tracking-wider text-[9px] transition-all cursor-pointer active:scale-95 shadow-sm flex items-center gap-1.5 ${
              translationsOpen
                ? "bg-[var(--bg)] text-[var(--text)] border-[var(--gold)]/60"
                : "bg-[var(--bg)] text-[var(--gold)] border-[var(--gold)]/40 hover:bg-[var(--gold)]/10"
            }`}
          >
            <Globe size={12} /> Content Translations
          </button>

          <button
            type="button"
            onClick={handleResetToDefault}
            className="px-3.5 py-2 border border-[var(--border)] hover:border-red-500 text-[var(--text)] hover:text-red-500 text-[9px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-95"
          >
            <RotateCcw size={11} className="inline mr-1" /> Reset Default
          </button>

          <button
            type="button"
            onClick={handleAddLink}
            className="px-4 py-2 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--gold)] hover:text-black border border-[var(--gold)]/40 text-[9px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-95 shadow-sm"
          >
            <Plus size={11} className="inline mr-1" /> Add Top Menu Link
          </button>

          <button
            type="button"
            onClick={handleSaveNavConfig}
            disabled={isSaving}
            className="px-6 py-2.5 bg-[var(--gold)] text-black hover:bg-white text-[9.5px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
          >
            {isSaving ? "Saving Links..." : "Save Navigation Sequence"}
          </button>
        </div>
      </div>

      <NavTranslationsPanel
        open={translationsOpen}
        controller={{
          activeLang: translationsActiveLang,
          drafts: translationDrafts,
          edited: translationsEdited,
          onLangChange: setTranslationsActiveLang,
          onNavChange: updateTranslationNav,
        }}
        baseLinks={navLinks}
        onClose={() => setTranslationsOpen(false)}
      />

      {/* Menu items list */}
      {isLoading ? (
        <div className="py-16 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse font-mono">
          Retrieving Navigation Configuration...
        </div>
      ) : (
        <div className="space-y-4">
          {navLinks.map((item, idx) => (
            <div
              key={item.id || idx}
              className="p-4 border border-[var(--border)] bg-[var(--bg)]/40 hover:border-[var(--gold)]/40 rounded-2xl space-y-3 transition-all shadow-sm"
            >
              {/* Primary Menu Item Row */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 w-full sm:flex-1">
                  <span className="w-7 h-7 rounded-xl bg-[var(--gold)]/15 text-[var(--gold)] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                    <div>
                      <label className="block text-[7.5px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                        Menu Label (e.g. Our Story)
                      </label>
                      <input
                        type="text"
                        required
                        value={item.label}
                        onChange={(e) => handleUpdateField(idx, "label", e.target.value)}
                        placeholder="e.g. Our Story"
                        className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-semibold focus:outline-none focus:border-[var(--gold)]"
                      />
                    </div>

                    <div>
                      <label className="block text-[7.5px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                        URL Route (e.g. /about or https://...)
                      </label>
                      <input
                        type="text"
                        required
                        value={item.href}
                        onChange={(e) => handleUpdateField(idx, "href", e.target.value)}
                        placeholder="e.g. /about or /shop"
                        className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono text-[var(--gold)] font-bold focus:outline-none focus:border-[var(--gold)]"
                      />
                    </div>
                  </div>
                </div>

                {/* Actions Bar */}
                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 w-full sm:w-auto border-t sm:border-t-0 border-[var(--border)]/30 pt-2 sm:pt-0">
                  {/* Open in New Tab Toggle */}
                  <label className="flex items-center gap-1.5 cursor-pointer text-[8px] font-bold uppercase text-[var(--muted)] hover:text-[var(--gold)]">
                    <input
                      type="checkbox"
                      checked={Boolean(item.openInNewTab)}
                      onChange={(e) => handleUpdateField(idx, "openInNewTab", e.target.checked)}
                      className="accent-[var(--gold)] w-3.5 h-3.5"
                    />
                    <ExternalLink size={11} /> New Tab
                  </label>

                  {/* Add Sub-menu Link */}
                  <button
                    type="button"
                    onClick={() => handleAddSubLink(idx)}
                    className="px-2.5 py-1 text-[8px] uppercase tracking-wider font-bold text-[var(--gold)] border border-[var(--gold)]/30 hover:bg-[var(--gold)]/10 rounded-lg transition-all"
                  >
                    + Dropdown Link
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, "up")}
                      className="w-7 h-7 rounded-lg border border-[var(--border)] text-[var(--text)] hover:border-[var(--gold)] hover:text-[var(--gold)] disabled:opacity-20 flex items-center justify-center cursor-pointer active:scale-95"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === navLinks.length - 1}
                      onClick={() => handleMove(idx, "down")}
                      className="w-7 h-7 rounded-lg border border-[var(--border)] text-[var(--text)] hover:border-[var(--gold)] hover:text-[var(--gold)] disabled:opacity-20 flex items-center justify-center cursor-pointer active:scale-95"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLink(idx)}
                      className="w-7 h-7 rounded-lg border border-red-500/20 text-red-500 hover:bg-red-500/10 flex items-center justify-center cursor-pointer active:scale-95"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Nested Sub-Links / Dropdown Items List */}
              {item.children && item.children.length > 0 && (
                <div className="pl-6 sm:pl-10 space-y-2 border-l-2 border-[var(--gold)]/40 ml-3 pt-2">
                  <span className="text-[7.5px] uppercase tracking-widest text-[var(--gold)] font-bold flex items-center gap-1">
                    <CornerDownRight size={10} /> Sub-Menu Dropdown Items ({item.children.length})
                  </span>

                  {item.children.map((sub, sIdx) => (
                    <div
                      key={sub.id || sIdx}
                      className="p-2.5 bg-[var(--card-bg)] border border-[var(--border)]/70 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1 w-full">
                        <input
                          type="text"
                          required
                          value={sub.label}
                          onChange={(e) => handleUpdateSubField(idx, sIdx, "label", e.target.value)}
                          placeholder="Sub-item label (e.g. Leather Care)"
                          className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-2.5 py-1 text-xs text-[var(--text)] focus:outline-none"
                        />
                        <input
                          type="text"
                          required
                          value={sub.href}
                          onChange={(e) => handleUpdateSubField(idx, sIdx, "href", e.target.value)}
                          placeholder="URL Route (e.g. /refund)"
                          className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-2.5 py-1 text-xs font-mono text-[var(--gold)] focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                        <label className="flex items-center gap-1 text-[7.5px] font-bold uppercase text-[var(--muted)]">
                          <input
                            type="checkbox"
                            checked={Boolean(sub.openInNewTab)}
                            onChange={(e) => handleUpdateSubField(idx, sIdx, "openInNewTab", e.target.checked)}
                            className="accent-[var(--gold)] w-3 h-3"
                          />
                          New Tab
                        </label>
                        <button
                          type="button"
                          disabled={sIdx === 0}
                          onClick={() => handleMoveSubLink(idx, sIdx, "up")}
                          className="w-6 h-6 rounded border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)] disabled:opacity-20 flex items-center justify-center"
                        >
                          <ArrowUp size={10} />
                        </button>
                        <button
                          type="button"
                          disabled={sIdx === item.children!.length - 1}
                          onClick={() => handleMoveSubLink(idx, sIdx, "down")}
                          className="w-6 h-6 rounded border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)] disabled:opacity-20 flex items-center justify-center"
                        >
                          <ArrowDown size={10} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSubLink(idx, sIdx)}
                          className="w-6 h-6 rounded border border-red-500/20 text-red-500 hover:bg-red-500/10 flex items-center justify-center"
                        >
                          <Trash2 size={10} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
