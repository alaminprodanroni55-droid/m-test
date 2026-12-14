// components/admin/PressLogosTab.tsx
// This client component provides an administrative interface for managing
// press partners and media logos displayed on the homepage press banner.
// It includes a form to add or edit press partners with an optional logo
// image (with direct upload support) and a redirect URL, and a list of all
// active press partners with reorder, edit, and delete functionality. The
// component is fully controlled via props and integrates with the press
// logos API.

"use client";

import { Award, ArrowDown, ArrowUp, Edit3, Trash2 } from "lucide-react";
import React from "react";

import AdminEmptyState from "@/components/admin/AdminEmptyState";
import type { AdminPressLogo, PressLogosTabProps } from "@/types/admin";

export default function PressLogosTab({
  editingPress,
  handleCreatePressLogo,
  handleDeletePressLogo,
  handleEditPressLogoClick,
  handleMovePressLogo,
  handlePressImageUpload,
  isLoadingPress,
  isUploadingPressImg,
  newPressLinkUrl,
  newPressLogoUrl,
  newPressName,
  pressLogos,
  resetPressForm,
  setNewPressLinkUrl,
  setNewPressLogoUrl,
  setNewPressName,
}: PressLogosTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadein text-left font-sans">
      {/* Left column: form for adding or editing a press partner */}
      <div className="lg:col-span-5 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm">
        <div className="flex justify-between items-center border-b border-[var(--border)] pb-3 mb-5">
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">
            {editingPress ? "Edit Press Partner" : "Add Press Partner or Media Logo"}
          </h3>
          {editingPress && resetPressForm && (
            <button
              type="button"
              onClick={resetPressForm}
              className="text-[9px] uppercase tracking-wider text-red-500 hover:underline font-bold cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleCreatePressLogo} className="flex flex-col gap-4 text-xs font-sans">
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Publication / Partner Name (e.g. VERVE JOURNAL)
            </label>
            <input
              type="text"
              required
              value={newPressName}
              onChange={(e) => setNewPressName(e.target.value)}
              placeholder="e.g. VERVE JOURNAL or HAUTE CHRONICLE"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Logo Image/SVG URL (Optional - if blank, clean typography will display)
            </label>
            <div className="flex gap-1.5 items-center">
              <input
                type="url"
                value={newPressLogoUrl}
                onChange={(e) => setNewPressLogoUrl(e.target.value)}
                placeholder="https://..."
                className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
              />
              <label className="px-3 py-2 border border-[var(--gold)]/30 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--text)] rounded cursor-pointer shrink-0 bg-[var(--bg)]">
                {isUploadingPressImg ? "Uploading..." : "Upload"}
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingPressImg}
                  onChange={handlePressImageUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Article Redirect URL (Optional)
            </label>
            <input
              type="text"
              value={newPressLinkUrl}
              onChange={(e) => setNewPressLinkUrl(e.target.value)}
              placeholder="https://example.com/press/feature-review"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none font-mono"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-[var(--gold)] text-black font-semibold uppercase tracking-widest rounded-lg mt-2 hover:bg-white transition-colors cursor-pointer"
          >
            {editingPress ? "Update Press Partner" : "+ Add Press Partner"}
          </button>
        </form>
      </div>

      {/* Right column: list of active press partners */}
      <div className="lg:col-span-7 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm p-6">
        <div className="border-b border-[var(--border)] pb-3 mb-5">
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">Active Press &amp; Media Partners</h3>
          <p className="text-xs text-[var(--muted)] mt-1">Partners displayed on the homepage logos banner.</p>
        </div>

        {isLoadingPress ? (
          <div className="py-16 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse">
            Retrieving press partners...
          </div>
        ) : pressLogos.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {pressLogos.map((item: AdminPressLogo, idx: number) => (
              <div
                key={item.id}
                className="p-4 border border-[var(--border)] rounded-2xl bg-[var(--bg)]/30 flex items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0 text-left">
                  <h4 className="font-serif text-sm font-bold text-[var(--text)] uppercase tracking-wider">{item.name}</h4>
                  {item.linkUrl && (
                    <a
                      href={item.linkUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[8px] text-[var(--gold)] font-mono block truncate hover:underline"
                    >
                      {item.linkUrl}
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {handleMovePressLogo && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleMovePressLogo(idx, "up")}
                        disabled={idx === 0}
                        title="Move partner up"
                        className="p-1.5 border border-[var(--border)] text-[var(--muted)] hover:border-[var(--gold)] hover:text-[var(--gold)] disabled:opacity-30 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer active:scale-95"
                      >
                        <ArrowUp size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleMovePressLogo(idx, "down")}
                        disabled={idx === pressLogos.length - 1}
                        title="Move partner down"
                        className="p-1.5 border border-[var(--border)] text-[var(--muted)] hover:border-[var(--gold)] hover:text-[var(--gold)] disabled:opacity-30 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer active:scale-95"
                      >
                        <ArrowDown size={11} />
                      </button>
                    </>
                  )}

                  {handleEditPressLogoClick && (
                    <button
                      type="button"
                      onClick={() => handleEditPressLogoClick(item)}
                      className="px-3 py-1.5 border border-[var(--gold)]/40 text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black text-[9px] uppercase font-bold tracking-wider rounded-lg transition-colors cursor-pointer flex items-center gap-1 active:scale-95"
                    >
                      <Edit3 size={11} /> Edit
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeletePressLogo(item.id)}
                    className="px-3 py-1.5 border border-red-500/30 text-red-500 hover:bg-red-500/10 text-[9px] uppercase font-bold tracking-wider rounded-lg transition-colors cursor-pointer flex items-center gap-1 active:scale-95"
                  >
                    <Trash2 size={11} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <AdminEmptyState
            icon={Award}
            title="No press partners yet"
            description="Upload press and media partner logos to showcase social proof on the homepage."
          />
        )}
      </div>
    </div>
  );
}
