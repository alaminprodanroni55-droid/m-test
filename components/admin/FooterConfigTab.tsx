// components/admin/FooterConfigTab.tsx
// This client component provides an administrative interface for configuring
// the store's footer. It includes a brand bio description, copyright text,
// and a dynamic navigation column builder that allows admins to add, delete,
// reorder, and edit footer links with support for opening links in new tabs.
// The component provides full CRUD operations for footer navigation columns
// and links, all persisted via the store settings API.

"use client";

import React from "react";
import { Trash2, ArrowUp, ArrowDown, ExternalLink, LayoutTemplate, Sparkles, FolderPlus, Globe } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";

import { confirmAction } from "@/lib/confirm";
import FooterTranslationsPanel from "./FooterTranslationsPanel";
import type { FooterTranslationsController } from "./FooterTranslationsPanel";
export interface FooterNavLink {
  label: string;
  href: string;
  openInNewTab?: boolean;
}

export interface FooterNavColumn {
  title: string;
  links: FooterNavLink[];
}

interface FooterConfigTabProps {
  footerBrandDesc: string;
  footerCopyrightText: string;
  footerNavColumns: FooterNavColumn[];
  handleSaveFooterConfig: (e: React.FormEvent) => void;
  isSavingSettings: boolean;
  setFooterBrandDesc: (value: string) => void;
  setFooterCopyrightText: (value: string) => void;
  setFooterNavColumns: React.Dispatch<React.SetStateAction<FooterNavColumn[]>> | ((columns: FooterNavColumn[]) => void);
  translationsOpen: boolean;
  onToggleTranslations: () => void;
  translationsController: FooterTranslationsController;
}

export default function FooterConfigTab({
  footerBrandDesc,
  footerCopyrightText,
  footerNavColumns = [],
  handleSaveFooterConfig,
  isSavingSettings,
  setFooterBrandDesc,
  setFooterCopyrightText,
  setFooterNavColumns,
  translationsOpen,
  onToggleTranslations,
  translationsController,
}: FooterConfigTabProps) {
  const { showToast, showConfirm } = useFeedback();

  // Adds a new empty column to the footer navigation.
  const handleAddColumn = () => {
    const newCol: FooterNavColumn = {
      title: "New Category",
      links: [
        { label: "New Page Link", href: "/shop", openInNewTab: false },
      ],
    };
    setFooterNavColumns([...footerNavColumns, newCol]);
    showToast("New footer navigation column added.", "info");
  };

  // Removes an entire column along with all its links
  const handleDeleteColumn = (cIdx: number) => {
    const targetTitle = footerNavColumns[cIdx]?.title || `Column #${cIdx + 1}`;
    
    if (showConfirm) {
      showConfirm({
        title: `Delete Column: ${targetTitle}?`,
        message: "Are you sure you want to remove this whole navigation column and all its links from the footer?",
        onConfirm: () => {
          const updated = footerNavColumns.filter((_, idx) => idx !== cIdx);
          setFooterNavColumns(updated);
          showToast(`Column "${targetTitle}" deleted.`, "info");
        },
      });
    } else if (confirmAction(`Are you sure you want to permanently delete "${targetTitle}" column?`)) {
      const updated = footerNavColumns.filter((_, idx) => idx !== cIdx);
      setFooterNavColumns(updated);
      showToast(`Column "${targetTitle}" deleted.`, "info");
    }
  };

  // Adds a new link to a specific column. Tolerates columns loaded from
  // legacy configs that may be missing their links array.
  const handleAddLink = (cIdx: number) => {
    const updated = [...footerNavColumns];
    updated[cIdx] = {
      ...updated[cIdx],
      links: [
        ...(updated[cIdx]?.links || []),
        { label: "New Link", href: "/shop", openInNewTab: false },
      ],
    };
    setFooterNavColumns(updated);
  };

  // Deletes a specific link from a column.
  const handleDeleteLink = (cIdx: number, lIdx: number) => {
    const updated = [...footerNavColumns];
    updated[cIdx] = {
      ...updated[cIdx],
      links: (updated[cIdx]?.links || []).filter((_, idx) => idx !== lIdx),
    };
    setFooterNavColumns(updated);
  };

  // Moves a link up or down within its column for reordering.
  const handleMoveLink = (cIdx: number, lIdx: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? lIdx - 1 : lIdx + 1;
    const currentLinks = [...(footerNavColumns[cIdx]?.links || [])];

    if (targetIdx < 0 || targetIdx >= currentLinks.length) return;

    const temp = currentLinks[lIdx];
    currentLinks[lIdx] = currentLinks[targetIdx];
    currentLinks[targetIdx] = temp;

    const updated = [...footerNavColumns];
    updated[cIdx] = { ...updated[cIdx], links: currentLinks };
    setFooterNavColumns(updated);
  };

  // Updates a specific field of a link (label, href, or openInNewTab).
  const handleUpdateLinkField = <K extends keyof FooterNavLink>(
    cIdx: number,
    lIdx: number,
    field: K,
    value: FooterNavLink[K]
  ) => {
    const updated = [...footerNavColumns];
    const currentLinks = [...(updated[cIdx]?.links || [])];
    currentLinks[lIdx] = { ...currentLinks[lIdx], [field]: value };
    updated[cIdx] = { ...updated[cIdx], links: currentLinks };
    setFooterNavColumns(updated);
  };

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm text-left animate-fadein font-sans space-y-6 select-none">
      {/* Header with action buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)]/40 pb-5">
        <div>
          <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5 flex items-center gap-1">
            <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
            Footer Architecture &amp; Navigation Studio
          </span>
          <h3 className="font-serif text-lg text-[var(--text)] font-semibold flex items-center gap-2">
            <LayoutTemplate size={18} className="text-[var(--gold)]" />
            Footer Brand Bio, Navigation Columns &amp; Copyright
          </h3>
          <p className="text-xs text-[var(--muted)] font-light mt-1">
            Customize the footer brand description, navigation columns (add/delete),
            reorder links, and update the copyright tagline.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            onClick={handleAddColumn}
            className="px-4 py-2.5 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--gold)] hover:text-black border border-[var(--gold)]/40 text-[9px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-95 shadow-sm flex items-center gap-1.5"
          >
            <FolderPlus size={13} /> + Add New Column
          </button>

          <button
            type="button"
            onClick={onToggleTranslations}
            className={`px-4 py-2.5 rounded-xl border font-bold uppercase tracking-wider text-[10px] transition-all cursor-pointer active:scale-95 shadow-sm flex items-center gap-1.5 ${
              translationsOpen
                ? "bg-[var(--bg)] text-[var(--text)] border-[var(--gold)]/60"
                : "bg-[var(--bg)] text-[var(--gold)] border-[var(--gold)]/40 hover:bg-[var(--gold)]/10"
            }`}
          >
            <Globe size={13} /> Content Translations
          </button>

          <button
            type="submit"
            form="footer-config-form"
            disabled={isSavingSettings}
            className="px-6 py-2.5 bg-[var(--gold)] text-black hover:bg-white text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
          >
            {isSavingSettings ? "Saving Settings..." : "Save Footer Config"}
          </button>
        </div>
      </div>

      <FooterTranslationsPanel
        open={translationsOpen}
        controller={translationsController}
        baseBrandDesc={footerBrandDesc}
        baseCopyright={footerCopyrightText}
        baseColumns={footerNavColumns}
        onClose={onToggleTranslations}
      />

      <form id="footer-config-form" onSubmit={handleSaveFooterConfig} className="space-y-6">
        {/* Brand description field */}
        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
            Footer Brand Bio Description
          </label>
          <textarea
            rows={3}
            value={footerBrandDesc}
            onChange={(e) => setFooterBrandDesc(e.target.value)}
            placeholder="Established on the philosophy of patience and precision..."
            className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl p-3.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none font-light leading-relaxed"
          />
        </div>

        {/* Copyright text field */}
        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
            Bottom Copyright Tagline Text (Follows © {new Date().getFullYear()} StoreName)
          </label>
          <input
            type="text"
            value={footerCopyrightText}
            onChange={(e) => setFooterCopyrightText(e.target.value)}
            placeholder="e.g., reserves. All rights protected."
            className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-mono font-medium"
          />
        </div>

        {/* Dynamic navigation columns builder */}
        <div className="border-t border-[var(--border)]/40 pt-5 space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-[9.5px] uppercase tracking-widest font-bold text-[var(--gold)] block">
              Navigation Link Columns ({footerNavColumns.length} Active Columns)
            </span>
            <span className="text-[8.5px] text-[var(--muted)] font-mono">
              Columns render side-by-side in footer
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {footerNavColumns.map((col: FooterNavColumn, cIdx: number) => (
              <div
                key={cIdx}
                className="p-4 border border-[var(--border)] bg-[var(--bg)]/40 hover:border-[var(--gold)]/40 rounded-2xl space-y-3.5 transition-all shadow-sm flex flex-col justify-between"
              >
                <div>
                  {/* Column header with editable title and action controls */}
                  <div className="flex flex-wrap sm:flex-nowrap justify-between items-center border-b border-[var(--border)]/40 pb-2.5 gap-2">
                    <input
                      type="text"
                      required
                      value={col.title}
                      onChange={(e) => {
                        const updated = [...footerNavColumns];
                        updated[cIdx] = { ...updated[cIdx], title: e.target.value };
                        setFooterNavColumns(updated);
                      }}
                      placeholder="Column Title (e.g. Explore)"
                      className="bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-2.5 py-1 text-xs font-serif font-bold text-[var(--gold)] uppercase focus:outline-none focus:border-[var(--gold)] flex-1 min-w-[120px]"
                    />

                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* Add new link to this column */}
                      <button
                        type="button"
                        onClick={() => handleAddLink(cIdx)}
                        className="px-2.5 py-1 text-[8.5px] uppercase font-bold text-[var(--gold)] bg-[var(--gold)]/10 hover:bg-[var(--gold)]/20 border border-[var(--gold)]/30 rounded-lg transition-all cursor-pointer shadow-xs active:scale-95"
                        title="Add link to this column"
                      >
                        + Add Link
                      </button>

                      {/* Delete entire column button */}
                      <button
                        type="button"
                        onClick={() => handleDeleteColumn(cIdx)}
                        className="px-2 py-1 text-red-500 hover:text-white hover:bg-red-500 bg-red-500/10 border border-red-500/30 rounded-lg transition-all cursor-pointer flex items-center gap-1 text-[8.5px] uppercase font-bold active:scale-95 shadow-xs"
                        title="Delete entire column"
                        aria-label={`Delete ${col.title} column`}
                      >
                        <Trash2 size={11} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  {/* Links list within the column */}
                  <div className="space-y-2 pt-2 max-h-64 overflow-y-auto no-scrollbar pr-1">
                    {col.links?.map((link: FooterNavLink, lIdx: number) => (
                      <div
                        key={lIdx}
                        className="p-2 bg-[var(--card-bg)] border border-[var(--border)]/60 rounded-xl flex flex-col gap-1.5 text-xs shadow-xs"
                      >
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            required
                            value={link.label}
                            onChange={(e) =>
                              handleUpdateLinkField(cIdx, lIdx, "label", e.target.value)
                            }
                            placeholder="Link Label (e.g. Our Story)"
                            className="w-1/2 bg-[var(--bg)] border border-[var(--border)] rounded-lg px-2 py-1 text-xs text-[var(--text)] font-semibold focus:outline-none"
                          />
                          <input
                            type="text"
                            required
                            value={link.href}
                            onChange={(e) =>
                              handleUpdateLinkField(cIdx, lIdx, "href", e.target.value)
                            }
                            placeholder="Route (e.g. /about)"
                            className="w-1/2 bg-[var(--bg)] border border-[var(--border)] rounded-lg px-2 py-1 text-xs font-mono text-[var(--gold)] focus:outline-none"
                          />
                        </div>

                        {/* Link controls: reorder, new tab toggle, and delete */}
                        <div className="flex items-center justify-between border-t border-[var(--border)]/30 pt-1 text-[8px]">
                          <label className="flex items-center gap-1 cursor-pointer font-bold uppercase text-[var(--muted)] hover:text-[var(--gold)]">
                            <input
                              type="checkbox"
                              checked={Boolean(link.openInNewTab)}
                              onChange={(e) =>
                                handleUpdateLinkField(cIdx, lIdx, "openInNewTab", e.target.checked)
                              }
                              className="accent-[var(--gold)] w-3 h-3 cursor-pointer"
                            />
                            <ExternalLink size={10} /> New Tab
                          </label>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={lIdx === 0}
                              onClick={() => handleMoveLink(cIdx, lIdx, "up")}
                              className="w-5 h-5 rounded border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)] disabled:opacity-20 flex items-center justify-center cursor-pointer"
                              title="Move link up"
                            >
                              <ArrowUp size={9} />
                            </button>

                            <button
                              type="button"
                              disabled={lIdx === col.links.length - 1}
                              onClick={() => handleMoveLink(cIdx, lIdx, "down")}
                              className="w-5 h-5 rounded border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)] disabled:opacity-20 flex items-center justify-center cursor-pointer"
                              title="Move link down"
                            >
                              <ArrowDown size={9} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteLink(cIdx, lIdx)}
                              className="w-5 h-5 rounded border border-red-500/20 text-red-500 hover:bg-red-500/10 flex items-center justify-center cursor-pointer ml-1"
                              title="Remove link"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}
