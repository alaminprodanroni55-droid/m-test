// components/admin/PressLogosTab.tsx
// This client component provides an administrative interface for managing
// press partners and media logos displayed on the homepage press banner.
// It includes a form to add new press partners with an optional logo image
// (with direct upload support) and a redirect URL, and a list of all active
// press partners with delete functionality. The component is fully controlled
// via props and integrates with the press logos API.

"use client";

import { Award } from "lucide-react";
import React from "react";

import AdminEmptyState from "@/components/admin/AdminEmptyState";

interface PressLogo {
  id: string;
  name: string;
  logoUrl?: string | null;
  linkUrl?: string | null;
  order?: number;
}

interface PressLogosTabProps {
  handleCreatePressLogo: (e: React.FormEvent) => void;
  handleDeletePressLogo: (id: string) => void;
  handlePressImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isLoadingPress: boolean;
  isUploadingPressImg: boolean;
  newPressLinkUrl: string;
  newPressLogoUrl: string;
  newPressName: string;
  pressLogos: PressLogo[];
  setNewPressLinkUrl: (value: string) => void;
  setNewPressLogoUrl: (value: string) => void;
  setNewPressName: (value: string) => void;
}

export default function PressLogosTab({
  handleCreatePressLogo,
  handleDeletePressLogo,
  handlePressImageUpload,
  isLoadingPress,
  isUploadingPressImg,
  newPressLinkUrl,
  newPressLogoUrl,
  newPressName,
  pressLogos,
  setNewPressLinkUrl,
  setNewPressLogoUrl,
  setNewPressName,
}: PressLogosTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadein text-left font-sans">
      {/* Left column: form for adding a new press partner */}
      <div className="lg:col-span-5 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm">
        <h3 className="font-serif text-lg text-[var(--text)] font-normal border-b border-[var(--border)] pb-3 mb-5">
          Add Press Partner or Media Logo
        </h3>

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
              type="url"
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
            + Add Press Partner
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
            {pressLogos.map((item: PressLogo) => (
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

                <button
                  type="button"
                  onClick={() => handleDeletePressLogo(item.id)}
                  className="px-3 py-1.5 border border-red-500/30 text-red-500 hover:bg-red-500/10 text-[8px] uppercase font-bold tracking-wider rounded-lg shrink-0 cursor-pointer"
                >
                  Delete
                </button>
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
