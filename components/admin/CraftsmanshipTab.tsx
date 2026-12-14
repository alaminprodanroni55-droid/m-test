// components/admin/CraftsmanshipTab.tsx
// This client component provides an administrative interface for managing the
// craftsmanship video banner section on the homepage. It allows admins to
// configure the video URL, poster image (with direct upload support), subtitle,
// main title, button label, and button redirect link. The component includes
// a poster image uploader that automatically converts uploaded images to WebP
// and provides a live preview.

"use client";

import React, { useState } from "react";
import { Video, Upload, Globe } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import type { CraftsmanshipTabProps } from "@/types/admin";
import { isValidVideoBannerUrl, isValidVideoBannerCtaHref } from "@/lib/video-banner";
import VideoBannerTranslationsPanel from "./VideoBannerTranslationsPanel";

export default function CraftsmanshipTab({
  craftsmanshipCtaLink,
  craftsmanshipCtaText,
  craftsmanshipPosterSrc,
  craftsmanshipSubtitle,
  craftsmanshipTitle,
  craftsmanshipVideoSrc,
  handleSaveStoreSettings,
  isCraftsmanshipDirty,
  isSavingSettings,
  setCraftsmanshipCtaLink,
  setCraftsmanshipCtaText,
  setCraftsmanshipPosterSrc,
  setCraftsmanshipSubtitle,
  setCraftsmanshipTitle,
  setCraftsmanshipVideoSrc,
}: CraftsmanshipTabProps) {
  const { showToast } = useFeedback();
  const [isUploadingPoster, setIsUploadingPoster] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [translationsOpen, setTranslationsOpen] = useState(false);

  // Blocks the save when any URL field holds a value the storefront cannot
  // render safely (script-style schemes, malformed links) so bad input never
  // reaches the database.
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (craftsmanshipVideoSrc.trim() && !isValidVideoBannerUrl(craftsmanshipVideoSrc)) {
      showToast("Video URL must be a full http(s):// link.", "error");
      return;
    }
    if (craftsmanshipPosterSrc.trim() && !isValidVideoBannerUrl(craftsmanshipPosterSrc)) {
      showToast("Poster URL must be a full http(s):// link.", "error");
      return;
    }
    if (craftsmanshipCtaLink.trim() && !isValidVideoBannerCtaHref(craftsmanshipCtaLink)) {
      showToast("Button link must be a relative route (/about) or a full http(s):// URL.", "error");
      return;
    }

    handleSaveStoreSettings?.(e);
  };

  // Handles direct video file upload for the craftsmanship banner
  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Enforce 50MB size limit for video uploads
    if (file.size > 50 * 1024 * 1024) {
      showToast("Video file exceeds 50MB limit.", "error");
      return;
    }

    setIsUploadingVideo(true);
    showToast("Uploading banner video...", "info");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "video-banner");

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        setCraftsmanshipVideoSrc(data.url);
        showToast("Banner video uploaded successfully!", "success");
      } else {
        showToast("Failed to upload video file.", "error");
      }
    } catch {
      showToast("Upload connection error.", "error");
    } finally {
      setIsUploadingVideo(false);
      e.target.value = "";
    }
  };

  // Handles uploading a poster image for the video banner.
  // The file is sent to the upload API, converted to WebP, and the resulting URL
  // is stored in the state.
  const handlePosterImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast("File size exceeds 5MB limit.", "error");
      return;
    }

    setIsUploadingPoster(true);
    showToast("Uploading video poster image...", "info");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "video-banner");

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        setCraftsmanshipPosterSrc(data.url);
        showToast("Poster image uploaded and converted to WebP!", "success");
      } else {
        showToast("Failed to upload poster image.", "error");
      }
    } catch {
      showToast("Upload connection error.", "error");
    } finally {
      setIsUploadingPoster(false);
      e.target.value = "";
    }
  };

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm text-left animate-fadein font-sans space-y-5 select-none">
      <div className="border-b border-[var(--border)]/40 pb-4">
        <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">
          Homepage Video Banner Manager
        </span>
        <h3 className="font-serif text-lg text-[var(--text)] font-semibold flex items-center gap-2">
          <Video size={18} className="text-[var(--gold)]" />
          Craftsmanship &amp; Heritage Video Banner
        </h3>
        <p className="text-xs text-[var(--muted)] font-light mt-1">
          Configure the video link, poster image, title, subtitle, and call-to-action button
          for the craftsmanship section on the homepage.
        </p>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-4 text-xs font-sans">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
              Video (URL or Direct MP4 Upload)
            </label>
            <div className="flex gap-1.5 items-center">
              <input 
                type="text" 
                value={craftsmanshipVideoSrc} 
                onChange={(e) => setCraftsmanshipVideoSrc(e.target.value)} 
                placeholder="https://.../video.mp4 or YouTube URL" 
                className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] font-mono focus:outline-none focus:border-[var(--gold)] min-w-0" 
              />
              <label className="px-3.5 py-2.5 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8.5px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--card-bg)] flex items-center gap-1 shadow-sm active:scale-95">
                <Upload size={10} />
                {isUploadingVideo ? "..." : "Upload Video"}
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  disabled={isUploadingVideo}
                  onChange={handleVideoUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Video preview thumbnail */}
            {craftsmanshipVideoSrc && (
              <div className="mt-2 relative aspect-[16/9] w-36 rounded-xl overflow-hidden border border-[var(--border)] bg-black shadow-inner">
                {/\.(mp4|webm|mov)(\?.*)?$/i.test(craftsmanshipVideoSrc) || craftsmanshipVideoSrc.includes("supabase.co") ? (
                  <video src={craftsmanshipVideoSrc} className="w-full h-full object-cover" muted autoPlay loop playsInline />
                ) : (
                  <iframe
                    src={craftsmanshipVideoSrc.replace("watch?v=", "embed/").replace("vimeo.com/", "player.vimeo.com/video/")}
                    className="w-full h-full border-0 pointer-events-none"
                    title="Video Preview"
                  />
                )}
                <span className="absolute bottom-1 left-1 bg-black/75 text-white text-[7px] font-bold uppercase px-1.5 py-0.5 rounded">
                  Video Preview
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
              Poster Image (URL or Direct Upload)
            </label>
            <div className="flex gap-1.5 items-center">
              <input 
                type="url" 
                value={craftsmanshipPosterSrc} 
                onChange={(e) => setCraftsmanshipPosterSrc(e.target.value)} 
                placeholder="https://.../poster.jpg" 
                className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] font-mono focus:outline-none focus:border-[var(--gold)] min-w-0" 
              />
              <label className="px-3.5 py-2.5 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8.5px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--card-bg)] flex items-center gap-1 shadow-sm active:scale-95">
                <Upload size={10} />
                {isUploadingPoster ? "..." : "Upload Poster"}
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingPoster}
                  onChange={handlePosterImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Poster preview */}
            {craftsmanshipPosterSrc && (
              <div className="mt-2 relative aspect-[16/9] w-36 rounded-xl overflow-hidden border border-[var(--border)] bg-black shadow-inner">
                <img loading="lazy" decoding="async" src={craftsmanshipPosterSrc} alt="Poster Preview" className="w-full h-full object-cover" />
                <span className="absolute bottom-1 left-1 bg-black/70 text-white text-[7px] font-bold uppercase px-1.5 py-0.5 rounded">
                  Poster Preview
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
              Subtitle Tagline
            </label>
            <input 
              type="text" 
              value={craftsmanshipSubtitle} 
              onChange={(e) => setCraftsmanshipSubtitle(e.target.value)} 
              placeholder="e.g., Every stitch tells a story..." 
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]" 
            />
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
              Main Section Title
            </label>
            <input 
              type="text" 
              value={craftsmanshipTitle} 
              onChange={(e) => setCraftsmanshipTitle(e.target.value)} 
              placeholder="e.g., Craftsmanship & Heritage" 
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] font-serif font-bold focus:outline-none focus:border-[var(--gold)]" 
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
              Button Label Text
            </label>
            <input 
              type="text" 
              value={craftsmanshipCtaText} 
              onChange={(e) => setCraftsmanshipCtaText(e.target.value)} 
              placeholder="e.g., Discover Our Artisanal Roots" 
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]" 
            />
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
              Button Redirect Route Link
            </label>
            <input 
              type="text" 
              value={craftsmanshipCtaLink} 
              onChange={(e) => setCraftsmanshipCtaLink(e.target.value)} 
              placeholder="e.g., /about or /shop" 
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs font-mono text-[var(--gold)] focus:outline-none focus:border-[var(--gold)]" 
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 flex-wrap pt-4 border-t border-[var(--border)]/40 mt-6">
          {isCraftsmanshipDirty && (
            <span className="text-[8px] font-bold uppercase tracking-widest text-amber-600 bg-amber-500/10 border border-amber-500/40 rounded-lg px-2.5 py-1">
              Unsaved Changes
            </span>
          )}

          <button
            type="button"
            onClick={() => setTranslationsOpen((prev) => !prev)}
            className={`px-4 py-3 rounded-xl border font-bold uppercase tracking-wider text-[10px] transition-all cursor-pointer active:scale-95 shadow-sm flex items-center gap-1.5 ${
              translationsOpen
                ? "bg-[var(--bg)] text-[var(--text)] border-[var(--gold)]/60"
                : "bg-[var(--bg)] text-[var(--gold)] border-[var(--gold)]/40 hover:bg-[var(--gold)]/10"
            }`}
          >
            <Globe size={13} /> Content Translations
          </button>

          <button 
            type="submit" 
            disabled={isSavingSettings}
            className="px-8 py-3.5 bg-[var(--gold)] text-black hover:bg-white text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
          >
            {isSavingSettings ? "Saving Banner..." : "Save Video Banner Settings"}
          </button>
        </div>
      </form>

      <VideoBannerTranslationsPanel open={translationsOpen} onClose={() => setTranslationsOpen(false)} />
    </div>
  );
}
