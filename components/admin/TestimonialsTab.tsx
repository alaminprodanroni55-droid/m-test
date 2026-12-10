// components/admin/TestimonialsTab.tsx
// This client component provides an administrative interface for managing
// client testimonials and stories displayed on the homepage. It includes a
// form to add new testimonials with fields for customer name, tagline,
// quote, avatar photo (with direct upload), rating, review image (with
// direct upload), and optional video URL. The component also lists all
// existing testimonials with delete functionality.

"use client";

import React, { useState, useEffect } from "react";
import { Upload, Camera, Trash2, Star, Edit3 } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import type { TestimonialsTabProps, AdminTestimonial } from "@/types/admin";

import AdminEmptyState from "@/components/admin/AdminEmptyState";

export default function TestimonialsTab({
  adminTestimonials = [],
  handleCreateTestimonial,
  handleDeleteTestimonial,
  isLoadingTestimonials,
  newTestAvatar,
  newTestImage,
  newTestName,
  newTestQuote,
  newTestRating,
  newTestTitle,
  newTestVideo,
  setNewTestAvatar,
  setNewTestImage,
  setNewTestName,
  setNewTestQuote,
  setNewTestRating,
  setNewTestTitle,
  setNewTestVideo,
}: TestimonialsTabProps) {
  const { showToast } = useFeedback();

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingReviewImg, setIsUploadingReviewImg] = useState(false);

  // Active editing state and local list synchronization
  const [editingItem, setEditingItem] = useState<AdminTestimonial | null>(null);
  const [_testimonialsList, setTestimonialsList] = useState<AdminTestimonial[]>(adminTestimonials);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  useEffect(() => {
    setTestimonialsList(adminTestimonials);
  }, [adminTestimonials]);

  // Populates form fields with existing story data for editing
  const handleStartEdit = (item: AdminTestimonial) => {
    setEditingItem(item);
    setNewTestName(item.name);
    setNewTestTitle(item.title || "");
    setNewTestQuote(item.quote);
    setNewTestAvatar(item.avatar || "");
    setNewTestRating(item.rating);
    setNewTestImage(item.image || "");
    setNewTestVideo(item.video || "");

    if (typeof window !== "undefined") {
      window.scrollTo({ top: 120, behavior: "smooth" });
    }
  };

  // Resets form fields and exits edit mode
  const handleCancelEdit = () => {
    setEditingItem(null);
    setNewTestName("");
    setNewTestTitle("Verified Patron · New York");
    setNewTestQuote("");
    setNewTestAvatar("");
    setNewTestRating(5);
    setNewTestImage("");
    setNewTestVideo("");
  };

  // Handles both new creation and in-place updates
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingItem) {
      if (!newTestName || !newTestQuote) {
        showToast("Please complete customer name and quote.", "error");
        return;
      }

      setIsSavingEdit(true);
      try {
        const res = await fetch("/api/testimonials", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingItem.id,
            name: newTestName,
            title: newTestTitle,
            avatar: newTestAvatar,
            quote: newTestQuote,
            rating: newTestRating,
            image: newTestImage,
            video: newTestVideo,
          }),
        });

        if (res.ok) {
          const updated: AdminTestimonial = await res.json();
          setTestimonialsList((prev) =>
            prev.map((t) => (t.id === editingItem.id ? updated : t))
          );
          showToast("Client story updated successfully!", "success");
          handleCancelEdit();
        } else {
          showToast("Failed to update story.", "error");
        }
      } catch {
        showToast("Connection error while updating.", "error");
      } finally {
        setIsSavingEdit(false);
      }
    } else {
      handleCreateTestimonial(e);
    }
  };

  // Handles uploading a customer avatar image via the upload API.
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast("Avatar image exceeds 5MB limit.", "error");
      return;
    }

    setIsUploadingAvatar(true);
    showToast("Uploading client avatar photo...", "info");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "testimonials-avatars");

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const data = await res.json();
        setNewTestAvatar(data.url);
        showToast("Avatar photo uploaded and converted to WebP!", "success");
      } else {
        showToast("Failed to upload avatar.", "error");
      }
    } catch {
      showToast("Upload connection error.", "error");
    } finally {
      setIsUploadingAvatar(false);
      e.target.value = "";
    }
  };

  // Handles uploading a review/screenshot image via the upload API.
  const handleReviewImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast("Review photo exceeds 5MB limit.", "error");
      return;
    }

    setIsUploadingReviewImg(true);
    showToast("Uploading review photo/screenshot...", "info");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "testimonials-photos");

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const data = await res.json();
        setNewTestImage(data.url);
        showToast("Review photo uploaded and converted to WebP!", "success");
      } else {
        showToast("Failed to upload review photo.", "error");
      }
    } catch {
      showToast("Upload connection error.", "error");
    } finally {
      setIsUploadingReviewImg(false);
      e.target.value = "";
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadein text-left font-sans select-none">
      {/* Left column: form for adding a new testimonial */}
      <div className="lg:col-span-5 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm">
        <div className="border-b border-[var(--border)]/40 pb-3 mb-5 flex justify-between items-center gap-2">
          <div>
            <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">
              Social Proof &amp; Stories
            </span>
            <h3 className="font-serif text-lg text-[var(--text)] font-semibold">
              {editingItem ? `Edit: ${editingItem.name}` : "Add Client Testimonial"}
            </h3>
            <p className="text-xs text-[var(--muted)] font-light mt-0.5">
              {editingItem 
                ? "Update client testimonial details and attachments." 
                : "Publish customer reviews, photos, and videos for the testimonials section on the homepage."}
            </p>
          </div>

          {editingItem && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="px-3 py-1.5 border border-red-500/30 text-red-500 hover:bg-red-500/10 text-[8.5px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer shrink-0"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmitForm} className="flex flex-col gap-4 text-xs font-sans">
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Customer Full Name
            </label>
            <input
              type="text"
              required
              value={newTestName}
              onChange={(e) => setNewTestName(e.target.value)}
              placeholder="e.g. Sofia Rossi"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-semibold"
            />
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Tagline / Verified Location
            </label>
            <input
              type="text"
              value={newTestTitle}
              onChange={(e) => setNewTestTitle(e.target.value)}
              placeholder="e.g. Verified Patron · Milan, Italy"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
            />
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Review Quote / Story
            </label>
            <textarea
              rows={3}
              required
              value={newTestQuote}
              onChange={(e) => setNewTestQuote(e.target.value)}
              placeholder="Write client feedback or story quote..."
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl p-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none font-light leading-relaxed"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold">
                Avatar Photo (URL or Direct Upload)
              </label>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold">
                Rating (1 - 5)
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2 flex gap-1.5 items-center">
                <input
                  type="url"
                  value={newTestAvatar}
                  onChange={(e) => setNewTestAvatar(e.target.value)}
                  placeholder="https://.../avatar.jpg"
                  className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-mono focus:outline-none min-w-0"
                />
                <label className="px-3 py-2 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--card-bg)] flex items-center gap-1 shadow-sm active:scale-95">
                  <Upload size={9} />
                  {isUploadingAvatar ? "..." : "Upload Avatar"}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isUploadingAvatar}
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={newTestRating}
                  onChange={(e) => setNewTestRating(Number(e.target.value))}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-bold text-center focus:outline-none font-serif"
                />
              </div>
            </div>

            {newTestAvatar && (
              <div className="mt-2 flex items-center gap-2">
                <div className="relative w-8 h-8 rounded-full overflow-hidden border border-[var(--gold)] bg-black shrink-0">
                  <img loading="lazy" decoding="async" src={newTestAvatar} alt="Avatar Preview" className="w-full h-full object-cover" />
                </div>
                <span className="text-[8px] font-mono text-[var(--muted)] truncate">Avatar Attached ✓</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Review Photo / Screenshot (URL or Direct Upload)
            </label>
            <div className="flex gap-1.5 items-center">
              <input
                type="url"
                value={newTestImage}
                onChange={(e) => setNewTestImage(e.target.value)}
                placeholder="https://.../screenshot.jpg"
                className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-mono focus:outline-none min-w-0"
              />
              <label className="px-3.5 py-2 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8.5px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--card-bg)] flex items-center gap-1 shadow-sm active:scale-95">
                <Camera size={10} />
                {isUploadingReviewImg ? "..." : "Upload Photo"}
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingReviewImg}
                  onChange={handleReviewImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            {newTestImage && (
              <div className="mt-2 relative aspect-[16/9] w-28 rounded-xl overflow-hidden border border-[var(--border)] bg-black shadow-inner">
                <img loading="lazy" decoding="async" src={newTestImage} alt="Review Photo Preview" className="w-full h-full object-cover" />
              </div>
            )}
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Review Video URL (.mp4 file) (Optional)
            </label>
            <input
              type="url"
              value={newTestVideo}
              onChange={(e) => setNewTestVideo(e.target.value)}
              placeholder="https://.../review-video.mp4"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-xs text-[var(--text)] font-mono focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSavingEdit}
            className="w-full py-3.5 bg-[var(--gold)] text-black hover:bg-white font-bold uppercase tracking-widest text-[9.5px] rounded-xl transition-all cursor-pointer mt-2 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)] disabled:opacity-50"
          >
            {isSavingEdit
              ? "Saving Changes..."
              : editingItem
              ? "✓ Update Client Story ➔"
              : "+ Publish Client Story ➔"}
          </button>
        </form>
      </div>

      {/* Right column: list of existing testimonials */}
      <div className="lg:col-span-7 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm p-6">
        <div className="border-b border-[var(--border)]/40 pb-3 mb-5 flex justify-between items-center">
          <div>
            <h3 className="font-serif text-lg text-[var(--text)] font-normal">
              Active Client Stories
            </h3>
            <p className="text-xs text-[var(--muted)] font-light mt-0.5">
              Customer stories displayed on the homepage testimonials carousel.
            </p>
          </div>
          <span className="text-[9px] font-mono font-bold text-[var(--gold)] bg-[var(--gold)]/10 px-2.5 py-1 rounded-full border border-[var(--gold)]/20 uppercase">
            {adminTestimonials?.length || 0} Stories
          </span>
        </div>

        {isLoadingTestimonials ? (
          <div className="py-20 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse">
            Retrieving client stories...
          </div>
        ) : adminTestimonials && adminTestimonials.length > 0 ? (
          <div className="grid grid-cols-1 gap-3.5">
            {adminTestimonials.map((item: AdminTestimonial) => (
              <div
                key={item.id}
                className="p-4 border border-[var(--border)] hover:border-[var(--gold)]/40 rounded-2xl bg-[var(--bg)]/30 flex items-center justify-between gap-4 transition-all shadow-sm"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* Avatar preview */}
                  <div className="w-10 h-10 rounded-full border border-[var(--border)] bg-black shrink-0 flex items-center justify-center font-bold text-[var(--gold)] overflow-hidden">
                    {item.avatar ? (
                      <img loading="lazy" decoding="async"
                        src={item.avatar}
                        alt={item.name}
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      item.name?.slice(0, 2).toUpperCase()
                    )}
                  </div>

                  <div className="space-y-0.5 min-w-0 text-left">
                    <div className="flex items-center gap-2">
                      <h4 className="font-serif text-xs font-semibold text-[var(--text)] truncate">
                        {item.name}
                      </h4>
                      <div className="flex text-[var(--gold)]">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} size={10} fill={i < Math.round(item.rating) ? "currentColor" : "none"} />
                        ))}
                      </div>
                    </div>
                    <p className="text-[10px] text-[var(--muted)] font-light italic truncate max-w-[180px] sm:max-w-[280px]">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {/* Edit Story Button */}
                  <button
                    type="button"
                    onClick={() => handleStartEdit(item)}
                    className="px-2.5 py-1.5 border border-[var(--gold)]/40 text-[var(--gold)] hover:bg-[var(--gold)]/10 text-[8.5px] uppercase font-bold tracking-wider rounded-xl cursor-pointer active:scale-95 transition-colors flex items-center gap-1"
                    title="Edit Story"
                  >
                    <Edit3 size={11} />
                    <span>Edit</span>
                  </button>

                  {/* Delete Story Button */}
                  <button
                    type="button"
                    onClick={() => {
                      handleDeleteTestimonial(item.id);
                      setTestimonialsList((prev) => prev.filter((t) => t.id !== item.id));
                      if (editingItem?.id === item.id) handleCancelEdit();
                    }}
                    className="p-2 border border-red-500/20 text-red-500 hover:bg-red-500/10 text-[8px] uppercase font-bold tracking-wider rounded-xl shrink-0 cursor-pointer active:scale-95 transition-colors"
                    title="Delete Story"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
<AdminEmptyState
            icon={Star}
            title="No testimonials yet"
            description="Publish curated client stories from the form above to build trust on the storefront."
          />
        )}
      </div>
    </div>
  );
}
