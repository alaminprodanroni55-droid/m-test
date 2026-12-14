// components/admin/HeroSliderTab.tsx
"use client";

import React, { useState } from "react";
import { Edit3, Image, Trash2, ArrowUp, ArrowDown, Languages } from "lucide-react";
import type { HeroSliderTabProps, AdminHeroSlide } from "@/types/admin";

import AdminEmptyState from "@/components/admin/AdminEmptyState";
import HeroSlideTranslationsPanel from "./HeroSlideTranslationsPanel";

export default function HeroSliderTab({
  editingSlide,
  handleCreateHeroSlide,
  handleDeleteHeroSlide,
  handleEditHeroSlideClick,
  handleMoveHeroSlide,
  handleMediaUpload,
  heroSlides = [],
  isLoadingHero,
  isUploadingMedia,
  newSlideCtaLink,
  newSlideCtaText,
  newSlideMediaUrl,
  newSlideSubtitle,
  newSlideTitle,
  newSlideType,
  resetHeroSlideForm,
  setNewSlideCtaLink,
  setNewSlideCtaText,
  setNewSlideMediaUrl,
  setNewSlideSubtitle,
  setNewSlideTitle,
  setNewSlideType,
}: HeroSliderTabProps) {
  const [translationsSlide, setTranslationsSlide] = useState<AdminHeroSlide | null>(null);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadein text-left font-sans select-none">
      {/* Left column: form for creating or editing a hero slide */}
      <div className="lg:col-span-5 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm">
        <div className="flex justify-between items-center border-b border-[var(--border)] pb-3 mb-5">
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">
            {editingSlide ? "Edit Hero Banner" : "Add New Hero Banner"}
          </h3>
          {editingSlide && resetHeroSlideForm && (
            <button
              type="button"
              onClick={resetHeroSlideForm}
              className="text-[9px] uppercase tracking-wider text-red-500 hover:underline font-bold cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleCreateHeroSlide} className="flex flex-col gap-4 text-xs font-sans">
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Slide Media Type
            </label>
            <select
              value={newSlideType}
              onChange={(e) => setNewSlideType(e.target.value as "image" | "video")}
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none cursor-pointer"
            >
              <option value="image">Image Banner</option>
              <option value="video">Video Banner (.mp4)</option>
            </select>
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Media URL / File Upload
            </label>
            <div className="flex gap-1.5 items-center">
              <input
                type="url"
                required
                value={newSlideMediaUrl}
                onChange={(e) => setNewSlideMediaUrl(e.target.value)}
                placeholder="https://..."
                className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
              />
              <label className="px-3 py-2 border border-[var(--gold)]/30 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--text)] rounded cursor-pointer transition-all shrink-0 bg-[var(--bg)]">
                {isUploadingMedia ? "Uploading..." : "Upload"}
                <input
                  type="file"
                  accept={newSlideType === "video" ? "video/*" : "image/*"}
                  disabled={isUploadingMedia}
                  onChange={handleMediaUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Subtitle Tagline
            </label>
            <input
              type="text"
              required
              value={newSlideSubtitle}
              onChange={(e) => setNewSlideSubtitle(e.target.value)}
              placeholder="e.g., Maison Curated Drop"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Main Headline Title
            </label>
            <textarea
              rows={2}
              required
              value={newSlideTitle}
              onChange={(e) => setNewSlideTitle(e.target.value)}
              placeholder="e.g., Defining Modern\nLuxury & Elegance"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none resize-none font-serif"
            />
            <p className="text-[7px] text-[var(--muted)] uppercase tracking-wider mt-0.5">Tip: Use \n for line breaks</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                Button Label
              </label>
              <input
                type="text"
                required
                value={newSlideCtaText}
                onChange={(e) => setNewSlideCtaText(e.target.value)}
                placeholder="e.g., Explore Collection"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                Button Redirect URL
              </label>
              <input
                type="text"
                required
                value={newSlideCtaLink}
                onChange={(e) => setNewSlideCtaLink(e.target.value)}
                placeholder="e.g., /shop or /about"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-[var(--gold)] text-black font-semibold uppercase tracking-widest rounded-lg mt-3 hover:bg-white transition-colors cursor-pointer"
          >
            {editingSlide ? "Update Hero Banner" : "+ Publish Banner to Hero Slider"}
          </button>
        </form>
      </div>

      {/* Right column: list of active hero slides with previews */}
      <div className="lg:col-span-7 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm p-6">
        <div className="border-b border-[var(--border)] pb-3 mb-5">
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">Active Banners Registry</h3>
          <p className="text-xs text-[var(--muted)] mt-1">Banners actively rotating on your homepage hero section.</p>
        </div>

        {isLoadingHero ? (
          <div className="py-16 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse">
            Atelier is retrieving hero banners...
          </div>
        ) : heroSlides.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {heroSlides.map((slide: AdminHeroSlide, idx: number) => (
              <div
                key={slide.id || idx}
                className="p-4 border border-[var(--border)] rounded-2xl bg-[var(--bg)]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {/* Media thumbnail preview */}
                  <div className="relative aspect-[16/9] w-28 rounded-xl overflow-hidden border border-[var(--border)] bg-black shrink-0">
                    {slide.type === "video" ? (
                      <video src={slide.mediaUrl} className="w-full h-full object-cover" muted />
                    ) : (
                      <img loading="lazy" decoding="async" src={slide.mediaUrl} alt={slide.title} className="w-full h-full object-cover" />
                    )}
                    <span className="absolute top-1 left-1 bg-black/80 text-white text-[7px] uppercase font-bold px-1.5 py-0.5 rounded">
                      {slide.type}
                    </span>
                  </div>

                  {/* Text details */}
                  <div className="space-y-0.5 min-w-0 text-left">
                    <span className="text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold block">
                      {slide.subtitle}
                    </span>
                    <h4 className="font-serif text-xs font-semibold text-[var(--text)] truncate max-w-[180px] sm:max-w-[240px]">
                      {slide.title.replace("\\n", " ")}
                    </h4>
                    <span className="text-[8px] font-mono text-[var(--muted)] block truncate">
                      CTA: &quot;{slide.ctaText}&quot; ➔ {slide.ctaLink}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                  {/* Reorder actions */}
                  {handleMoveHeroSlide && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleMoveHeroSlide(idx, "up")}
                        disabled={idx === 0}
                        title="Move banner up"
                        className="p-1.5 border border-[var(--border)] text-[var(--muted)] hover:border-[var(--gold)] hover:text-[var(--gold)] disabled:opacity-30 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer active:scale-95"
                      >
                        <ArrowUp size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleMoveHeroSlide(idx, "down")}
                        disabled={idx === heroSlides.length - 1}
                        title="Move banner down"
                        className="p-1.5 border border-[var(--border)] text-[var(--muted)] hover:border-[var(--gold)] hover:text-[var(--gold)] disabled:opacity-30 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer active:scale-95"
                      >
                        <ArrowDown size={11} />
                      </button>
                    </>
                  )}

                  {/* Per-banner translations action */}
                  <button
                    type="button"
                    onClick={() => setTranslationsSlide((prev) => (prev?.id === slide.id ? null : slide))}
                    className={`px-3 py-1.5 border text-[9px] uppercase font-bold tracking-wider rounded-lg transition-colors cursor-pointer flex items-center gap-1 active:scale-95 ${
                      translationsSlide?.id === slide.id
                        ? "bg-[var(--gold)] text-black border-[var(--gold)]"
                        : "border-[var(--gold)]/40 text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black"
                    }`}
                  >
                    <Languages size={11} /> Translate
                  </button>

                  {/* Edit action button */}
                  {handleEditHeroSlideClick && (
                    <button
                      type="button"
                      onClick={() => handleEditHeroSlideClick(slide)}
                      className="px-3 py-1.5 border border-[var(--gold)]/40 text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black text-[9px] uppercase font-bold tracking-wider rounded-lg transition-colors cursor-pointer flex items-center gap-1 active:scale-95"
                    >
                      <Edit3 size={11} /> Edit
                    </button>
                  )}

                  {/* Delete action button */}
                  <button
                    type="button"
                    onClick={() => handleDeleteHeroSlide(slide.id)}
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
            icon={Image}
            title="No hero slides yet"
            description="Create your first hero banner with the form above to headline the homepage."
          />
        )}

        <HeroSlideTranslationsPanel
          open={!!translationsSlide}
          slide={translationsSlide}
          onClose={() => setTranslationsSlide(null)}
        />
      </div>
    </div>
  );
}
