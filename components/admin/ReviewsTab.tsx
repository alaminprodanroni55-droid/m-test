// components/admin/ReviewsTab.tsx
// This client component provides a comprehensive administrative interface for
// managing customer reviews. It displays a list of reviews with the associated
// product, author, rating, content, and any Atelier responses. Admins can add
// custom reviews (with manual verification and helpful vote counts), reply to
// existing reviews as the Atelier, and edit or delete reviews. The component
// also supports uploading review images and author avatars via the upload API.

"use client";

import React, { useState } from "react";
import { Search, Star, Upload } from "lucide-react";
import type { ReviewsTabProps, AdminReview } from "@/types/admin";
import type { Product } from "@/types/ecommerce";

import AdminEmptyState from "@/components/admin/AdminEmptyState";

export default function ReviewsTab({
  adminReplyText,
  adminReviews = [],
  editingReviewItem,
  handleRevAvatarUpload,
  isLoadingReviews,
  isUploadingRevAvatar,
  replyingReview,
  revAuthor,
  revAvatar,
  revContent,
  revDate,
  revHelpfulCount,
  revImagesText = "",
  revProductId,
  revRating,
  revResponse,
  revTitle,
  revVerified,
  revVideosText = "",
  reviewModalOpen,
  reviewSearchQuery,
  setAdminReplyText,
  setAdminReviews,
  setEditingReviewItem,
  setReplyingReview,
  setRevAuthor,
  setRevAvatar,
  setRevContent,
  setRevDate,
  setRevHelpfulCount,
  setRevImagesText,
  setRevProductId,
  setRevRating,
  setRevResponse,
  setRevTitle,
  setRevVerified,
  setRevVideosText,
  setReviewModalOpen,
  setReviewSearchQuery,
  showConfirm,
  showToast,
  products = [],
}: ReviewsTabProps) {
  const [prodSearchQuery, setProdSearchQuery] = useState("");
  const [isProdDropdownOpen, setIsProdDropdownOpen] = useState(false);
  const [isUploadingRevPhotos, setIsUploadingRevPhotos] = useState(false);

  // Resolves the product associated with the currently selected review.
  const selectedProduct = products.find((p: Product) => p.id === Number(revProductId)) || products[0];

  // Approves or hides a review through the moderation status field. Status
  // changes re-sync the product's public rating server-side.
  const setReviewStatus = async (rev: AdminReview, status: "Approved" | "Hidden") => {
    try {
      const res = await fetch(`/api/reviews?reviewId=${rev.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const updated = await res.json();
        setAdminReviews((prev: AdminReview[]) =>
          prev.map((item: AdminReview) => (item.id === rev.id ? { ...item, status: updated.status } : item))
        );
        showToast(
          status === "Approved" ? "Review approved and visible on the storefront." : "Review hidden from the storefront.",
          "info"
        );
      } else {
        showToast("Failed to update review status.", "error");
      }
    } catch {
      showToast("Connection error while updating review status.", "error");
    }
  };

  // Filters products for the searchable dropdown when assigning a product to a review.
  const filteredTargetProducts = products.filter((p: Product) => {
    if (!prodSearchQuery.trim()) return true;
    const q = prodSearchQuery.toLowerCase().trim();
    return (
      p.title.toLowerCase().includes(q) ||
      (p.sku && p.sku.toLowerCase().includes(q)) ||
      String(p.id).includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  // Handles bulk upload of review photos and updates the comma-separated image URLs state.
  const handleReviewPhotosUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingRevPhotos(true);
    showToast(`Uploading ${files.length} review photo(s)...`, "info");

    try {
      const uploadPromises = Array.from(files).map(async (file) => {
        if (file.size > 5 * 1024 * 1024) return null;
        const formData = new FormData();
        formData.append("file", file);
        formData.append("folder", "reviews");

        const res = await fetch("/api/upload", { method: "POST", body: formData });
        if (res.ok) {
          const data = await res.json();
          return data.url as string;
        }
        return null;
      });

      const uploadedUrls = (await Promise.all(uploadPromises)).filter(Boolean) as string[];

      if (uploadedUrls.length > 0) {
        const existing: string[] = revImagesText
          ? revImagesText.split(",").map((s: string) => s.trim()).filter(Boolean)
          : [];
        const combined = Array.from(new Set([...existing, ...uploadedUrls]));
        setRevImagesText(combined.join(", "));
        showToast(`${uploadedUrls.length} photo(s) uploaded and attached!`, "success");
      }
    } catch {
      showToast("Photo upload failed.", "error");
    } finally {
      setIsUploadingRevPhotos(false);
      e.target.value = "";
    }
  };

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm animate-fadein text-left font-sans select-none">
      {/* Header with title and Add Custom Review button */}
      <div className="p-6 border-b border-[var(--border)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">
            Customer Feedback &amp; Verification Hub
          </span>
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">Customer Reviews &amp; Atelier Responses</h3>
          <p className="text-xs text-[var(--muted)] mt-1">Manage reviews, reply as Atelier, or publish custom verified feedback.</p>
        </div>
        <button 
          type="button"
          onClick={() => {
            // Reset form fields to default values and open the modal for a new review.
            setEditingReviewItem(null);
            setRevProductId(products[0]?.id || "");
            setProdSearchQuery("");
            setIsProdDropdownOpen(false);
            setRevAuthor("");
            setRevAvatar("");
            setRevRating(5);
            setRevTitle("");
            setRevContent("");
            setRevVerified(true);
            setRevResponse("");
            setRevImagesText("");
            setRevVideosText("");
            setRevDate(new Date().toISOString().split("T")[0]);
            setRevHelpfulCount(Math.floor(Math.random() * 8) + 3);
            setReviewModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-black bg-[var(--gold)] font-bold px-4 py-2.5 rounded-xl hover:bg-white transition-all cursor-pointer shadow-sm active:scale-95 shrink-0"
        >
          + Add Custom Review
        </button>
      </div>

      {/* Search bar and total count */}
      <div className="p-4 bg-[var(--bg)]/30 border-b border-[var(--border)]/60 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
          <input
            type="text"
            placeholder="Search by author, headline, content or product..."
            value={reviewSearchQuery}
            onChange={(e) => setReviewSearchQuery(e.target.value)}
            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 pl-9 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
          />
          <Search size={13} className="absolute left-3 top-3 text-[var(--muted)]" />
        </div>
        <span className="text-[10px] text-[var(--muted)] uppercase font-semibold">
          {adminReviews?.length || 0} total reviews logged
        </span>
      </div>

      {/* Reviews list */}
      {isLoadingReviews ? (
        <div className="py-20 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse">
          Retrieving reviews directory...
        </div>
      ) : adminReviews && adminReviews.length > 0 ? (
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {adminReviews
            .filter((r: AdminReview) => !reviewSearchQuery.trim() || r.author.toLowerCase().includes(reviewSearchQuery.toLowerCase()) || r.title.toLowerCase().includes(reviewSearchQuery.toLowerCase()))
            .map((rev: AdminReview) => {
              const matchedProd = products.find((p: Product) => p.id === rev.productId);

              return (
                <div key={rev.id} className="p-4 border border-[var(--border)] rounded-2xl bg-[var(--bg)]/30 space-y-3 relative flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start border-b border-[var(--border)]/40 pb-2.5">
                      <div className="space-y-0.5">
                        <span className="text-[8px] font-bold uppercase tracking-widest text-[var(--gold)] block">
                          Product: {matchedProd ? matchedProd.title : `#ID ${rev.productId}`}
                        </span>
                        <h5 className="font-serif text-xs font-bold text-[var(--text)]">{rev.author}</h5>
                        {rev.status && rev.status !== "Approved" && (
                          <span className={`text-[7px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                            rev.status === "Pending"
                              ? "bg-amber-500/15 text-amber-600"
                              : "bg-red-500/10 text-red-500"
                          }`}>
                            {rev.status}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-[var(--gold)]">
                        <Star size={12} fill="currentColor" />
                        <span className="font-bold text-xs font-serif">{rev.rating}</span>
                      </div>
                    </div>

                    <div className="pt-2 text-xs space-y-1">
                      <h6 className="font-semibold text-[var(--text)]">{rev.title}</h6>
                      <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed line-clamp-3">{rev.content}</p>
                    </div>

                    {rev.response && (
                      <div className="mt-3 p-2.5 bg-[var(--gold)]/10 border-l-2 border-[var(--gold)] rounded-r-lg text-[10px] space-y-0.5">
                        <span className="font-bold text-[var(--gold)] block uppercase tracking-wider text-[7.5px]">Atelier Response:</span>
                        <p className="text-[var(--text)] italic font-light">&ldquo;{rev.response}&rdquo;</p>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-[var(--border)]/40 pt-3 flex items-center justify-between gap-2 text-[9px] uppercase font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingReview(rev);
                        setAdminReplyText(rev.response || "");
                      }}
                      className="text-[var(--gold)] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      💬 {rev.response ? "Edit Reply" : "Add Reply"}
                    </button>

                    <div className="flex gap-2">
                      {rev.status !== "Approved" ? (
                        <button
                          type="button"
                          onClick={() => void setReviewStatus(rev, "Approved")}
                          className="text-green-600 hover:underline cursor-pointer"
                        >
                          Approve
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void setReviewStatus(rev, "Hidden")}
                          className="text-[var(--muted)] hover:underline cursor-pointer"
                        >
                          Hide
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          // Populate the edit modal with the selected review's data.
                          setEditingReviewItem(rev);
                          setRevProductId(rev.productId);
                          setProdSearchQuery("");
                          setIsProdDropdownOpen(false);
                          setRevAuthor(rev.author);
                          setRevAvatar(rev.avatar || "");
                          setRevRating(rev.rating);
                          setRevTitle(rev.title);
                          setRevContent(rev.content);
                          setRevVerified(rev.verified);
                          setRevResponse(rev.response || "");
                          setRevImagesText(Array.isArray(rev.images) ? rev.images.join(", ") : "");
                          setRevVideosText(Array.isArray(rev.videos) ? rev.videos.join(", ") : "");
                          setRevDate(rev.date ? new Date(rev.date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0]);
                          setRevHelpfulCount(Number(rev.helpfulCount || 0));
                          setReviewModalOpen(true);
                        }}
                        className="text-amber-500 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          showConfirm({
                            title: "Delete Review",
                            message: `Permanently delete review by ${rev.author}?`,
                            onConfirm: async () => {
                              try {
                                const res = await fetch(`/api/reviews?reviewId=${rev.id}`, { method: "DELETE" });
                                if (res.ok) {
                                  setAdminReviews((prev: AdminReview[]) => prev.filter((item: AdminReview) => item.id !== rev.id));
                                  showToast("Review deleted and rating synced.", "info");
                                }
                              } catch {
                                showToast("Failed to delete review.", "error");
                              }
                            }
                          });
                        }}
                        className="text-red-500 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      ) : (
        <AdminEmptyState
            icon={Star}
            title="No customer reviews yet"
            description="Once shoppers review their purchases, they will land here for moderation and replies."
          />
      )}

      {/* Modal for posting/editing an Atelier reply to a review */}
      {replyingReview && (
        <div onClick={() => setReplyingReview(null)} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[400] flex items-center justify-center p-4 animate-fadein select-none">
          <div onClick={(e) => e.stopPropagation()} className="bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-6 w-full max-w-md shadow-2xl relative text-left">
            <button type="button" onClick={() => setReplyingReview(null)} className="absolute top-4 right-4 text-[var(--muted)] hover:text-white cursor-pointer">✕</button>
            
            <span className="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block mb-1">Official Response</span>
            <h4 className="font-serif text-sm font-semibold text-[var(--text)] mb-3">Reply to {replyingReview.author}&apos;s Review</h4>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await fetch(`/api/reviews?reviewId=${replyingReview.id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ response: adminReplyText }),
                  });

                  if (res.ok) {
                    const updated = await res.json();
                    setAdminReviews((prev: AdminReview[]) => prev.map((r: AdminReview) => r.id === replyingReview.id ? updated : r));
                    showToast("Atelier official response published!", "success");
                    setReplyingReview(null);
                  }
                } catch {
                  showToast("Failed to save reply.", "error");
                }
              }}
              className="space-y-3.5 text-xs"
            >
              <textarea
                rows={4}
                required
                value={adminReplyText}
                onChange={(e) => setAdminReplyText(e.target.value)}
                placeholder="Write official Atelier response..."
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl p-3 text-xs focus:outline-none focus:border-[var(--gold)] resize-none"
              />
              <button type="submit" className="w-full py-2.5 bg-[var(--gold)] text-black font-bold uppercase tracking-widest text-[9px] rounded-xl hover:bg-white transition-colors cursor-pointer">
                Publish Atelier Response ➔
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal for adding or editing a review */}
      {reviewModalOpen && (
        <div onClick={() => setReviewModalOpen(false)} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[400] flex items-center justify-center p-4 animate-fadein select-none">
          <div onClick={(e) => e.stopPropagation()} className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 w-full max-w-lg max-h-[88vh] overflow-y-auto no-scrollbar shadow-2xl relative text-left">
            <button type="button" onClick={() => setReviewModalOpen(false)} className="absolute top-4 right-4 text-[var(--muted)] hover:text-white cursor-pointer w-7 h-7 rounded-full bg-[var(--bg)] flex items-center justify-center">✕</button>

            <h4 className="font-serif text-base font-semibold text-[var(--text)] mb-4">
              {editingReviewItem ? "Edit Customer Review" : "Publish Custom Review"}
            </h4>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!revProductId) {
                  showToast("Please select a target product.", "error");
                  return;
                }
                if (!revAuthor || !revTitle || !revContent) {
                  showToast("Please complete required review fields.", "error");
                  return;
                }

                const imagesArray = revImagesText ? revImagesText.split(",").map((s: string) => s.trim()).filter(Boolean) : [];
                const videosArray = revVideosText ? revVideosText.split(",").map((s: string) => s.trim()).filter(Boolean) : [];

                try {
                  if (editingReviewItem) {
                    // Update existing review via PATCH.
                    const res = await fetch(`/api/reviews?reviewId=${editingReviewItem.id}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        author: revAuthor,
                        avatar: revAvatar || null,
                        rating: Number(revRating),
                        title: revTitle,
                        content: revContent,
                        verified: revVerified,
                        response: revResponse || null,
                        date: revDate || undefined,
                        helpfulCount: Number(revHelpfulCount || 0),
                        images: imagesArray,
                        videos: videosArray,
                      }),
                    });

                    if (res.ok) {
                      const updated = await res.json();
                      setAdminReviews((prev: AdminReview[]) => prev.map((r: AdminReview) => r.id === editingReviewItem.id ? updated : r));
                      showToast("Review updated and product rating synced!", "success");
                      setReviewModalOpen(false);
                    }
                  } else {
                    // Create a new review via POST.
                    const res = await fetch("/api/reviews", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        productId: Number(revProductId),
                        author: revAuthor,
                        avatar: revAvatar || null,
                        rating: Number(revRating),
                        title: revTitle,
                        content: revContent,
                        verified: revVerified,
                        response: revResponse || null,
                        date: revDate || undefined,
                        helpfulCount: Number(revHelpfulCount || 0),
                        images: imagesArray,
                        videos: videosArray,
                      }),
                    });

                    if (res.ok) {
                      const created = await res.json();
                      setAdminReviews((prev: AdminReview[]) => [created, ...prev]);
                      showToast("New review published live!", "success");
                      setReviewModalOpen(false);
                    }
                  }
                } catch {
                  showToast("Error saving review.", "error");
                }
              }}
              className="space-y-4 text-xs font-sans"
            >
              {/* Searchable product selection for the review */}
              <div className="relative">
                <label className="block text-[8px] uppercase tracking-wider font-bold text-[var(--gold)] mb-1">
                  Target Product (Searchable 1000+ Items)
                </label>

                {!editingReviewItem ? (
                  <div className="space-y-2">
                    {selectedProduct && (
                      <div className="p-2.5 bg-[var(--bg)]/60 border border-[var(--border)] rounded-2xl flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative w-9 h-11 rounded-lg overflow-hidden border border-[var(--border)] bg-black shrink-0">
                            <img loading="lazy" decoding="async" src={selectedProduct.image} alt={selectedProduct.title} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0">
                            <span className="font-serif text-xs font-bold text-[var(--text)] block truncate">
                              {selectedProduct.title}
                            </span>
                            <span className="text-[9px] font-mono text-[var(--gold)] block">
                              ${selectedProduct.price} · {selectedProduct.category}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setIsProdDropdownOpen(!isProdDropdownOpen)}
                          className="px-3 py-1 bg-[var(--card-bg)] border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8.5px] font-bold uppercase tracking-wider text-[var(--gold)] rounded-lg transition-all shrink-0 cursor-pointer"
                        >
                          {isProdDropdownOpen ? "Close List" : "Change Product"}
                        </button>
                      </div>
                    )}

                    {isProdDropdownOpen && (
                      <div className="p-3 bg-[var(--card-bg)] border border-[var(--gold)]/40 rounded-2xl space-y-2 shadow-2xl animate-fadein">
                        <div className="relative">
                          <input
                            type="text"
                            value={prodSearchQuery}
                            onChange={(e) => setProdSearchQuery(e.target.value)}
                            placeholder="Search by Title, SKU, or Category..."
                            className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 pl-8 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                            autoFocus
                          />
                          <Search size={12} className="absolute left-2.5 top-2.5 text-[var(--muted)]" />
                        </div>

                        <div className="max-h-44 overflow-y-auto no-scrollbar divide-y divide-[var(--border)]/40 border border-[var(--border)]/40 rounded-xl">
                          {filteredTargetProducts.length > 0 ? (
                            filteredTargetProducts.map((p: Product) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  setRevProductId(p.id);
                                  setIsProdDropdownOpen(false);
                                  setProdSearchQuery("");
                                }}
                                className={`w-full p-2 text-left hover:bg-[var(--gold)]/10 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                  p.id === Number(revProductId) ? "bg-[var(--gold)]/15 font-bold" : ""
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="w-8 h-10 rounded-lg overflow-hidden border border-[var(--border)] shrink-0 bg-black">
                                    <img loading="lazy" decoding="async" src={p.image} alt={p.title} className="w-full h-full object-cover" />
                                  </div>
                                  <div className="min-w-0">
                                    <span className="text-xs text-[var(--text)] block truncate">{p.title}</span>
                                    <span className="text-[8px] font-mono text-[var(--muted)]">{p.category} · #{p.sku || p.id}</span>
                                  </div>
                                </div>
                                <span className="font-serif text-xs font-bold text-[var(--gold)] shrink-0">${p.price}</span>
                              </button>
                            ))
                          ) : (
                            <div className="p-4 text-center text-xs text-[var(--muted)]">No matching products found.</div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-2.5 bg-[var(--bg)]/40 border border-[var(--border)] rounded-xl text-xs font-bold text-[var(--text)]">
                    Target: {selectedProduct?.title || `#${revProductId}`}
                  </div>
                )}
              </div>

              {/* Author name and rating */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[8px] uppercase font-bold text-[var(--muted)] mb-1">Author Name</label>
                  <input type="text" required value={revAuthor} onChange={(e) => setRevAuthor(e.target.value)} placeholder="e.g. Marcus Vance" className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="block text-[8px] uppercase font-bold text-[var(--muted)] mb-1">Rating (1 - 5)</label>
                  <input type="number" min={1} max={5} required value={revRating} onChange={(e) => setRevRating(Number(e.target.value))} className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-bold" />
                </div>
              </div>

              {/* Author avatar upload */}
              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  Author Profile Avatar Photo
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    type="url"
                    value={revAvatar}
                    onChange={(e) => setRevAvatar(e.target.value)}
                    placeholder="https://.../avatar.jpg or click Upload"
                    className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none"
                  />
                  <label className="px-3 py-2 border border-[var(--gold)]/30 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--text)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all bg-[var(--bg)] shrink-0">
                    {isUploadingRevAvatar ? "Uploading..." : "Upload Photo"}
                    <input type="file" accept="image/*" disabled={isUploadingRevAvatar} onChange={handleRevAvatarUpload} className="hidden" />
                  </label>
                </div>
                {revAvatar && (
                  <div className="mt-2 relative w-8 h-8 rounded-full overflow-hidden border border-[var(--gold)] bg-black shrink-0">
                    <img loading="lazy" decoding="async" src={revAvatar} alt="Avatar preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              {/* Review date and helpful votes */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    Review Date
                  </label>
                  <input
                    type="date"
                    required
                    value={revDate}
                    onChange={(e) => setRevDate(e.target.value)}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono focus:outline-none text-[var(--text)]"
                  />
                </div>

                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    Helpful Votes Count
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={revHelpfulCount}
                    onChange={(e) => setRevHelpfulCount(Number(e.target.value))}
                    placeholder="e.g. 12"
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono font-bold text-[var(--gold)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[8px] uppercase font-bold text-[var(--muted)] mb-1">Review Headline</label>
                <input type="text" required value={revTitle} onChange={(e) => setRevTitle(e.target.value)} placeholder="e.g. Exceptional Craftsmanship" className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs" />
              </div>

              <div>
                <label className="block text-[8px] uppercase font-bold text-[var(--muted)] mb-1">Review Content Body</label>
                <textarea rows={3} required value={revContent} onChange={(e) => setRevContent(e.target.value)} placeholder="Full review description..." className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs resize-none" />
              </div>

              {/* Attached customer photos (multi-upload supported) */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[8px] uppercase font-bold text-[var(--muted)]">
                    Attached Customer Photos (URLs or Multi-Upload)
                  </label>
                  
                  <label className="px-3 py-1 bg-[var(--bg)] border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-lg cursor-pointer transition-all flex items-center gap-1">
                    <Upload size={9} />
                    {isUploadingRevPhotos ? "Uploading..." : "+ Upload Photos"}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isUploadingRevPhotos}
                      onChange={handleReviewPhotosUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <input 
                  type="text" 
                  value={revImagesText} 
                  onChange={(e) => setRevImagesText(e.target.value)} 
                  placeholder="https://.../img1.jpg, https://.../img2.jpg" 
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono" 
                />

                {revImagesText && (
                  <div className="flex gap-2 flex-wrap pt-2">
                    {revImagesText
                      .split(",")
                      .map((s: string) => s.trim())
                      .filter(Boolean)
                      .map((imgUrl: string, imgIdx: number) => (
                        <div key={imgIdx} className="relative w-12 h-12 rounded-xl overflow-hidden border border-[var(--gold)] bg-black group shrink-0">
                          <img loading="lazy" decoding="async" src={imgUrl} alt="Review preview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => {
                              const current: string[] = revImagesText
                                .split(",")
                                .map((s: string) => s.trim())
                                .filter(Boolean);
                              const updated = current.filter((_: string, i: number) => i !== imgIdx);
                              setRevImagesText(updated.join(", "));
                            }}
                            className="absolute top-0.5 right-0.5 bg-black/80 text-red-400 hover:text-white rounded-full p-0.5 text-[8px] cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">Attached Video Links (Comma-separated URLs)</label>
                <input type="text" value={revVideosText} onChange={(e) => setRevVideosText(e.target.value)} placeholder="https://youtube.com/shorts/..." className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono" />
              </div>

              {/* Verified patron badge toggle */}
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold select-none pt-1">
                <input type="checkbox" checked={revVerified} onChange={(e) => setRevVerified(e.target.checked)} className="accent-[var(--gold)] w-4 h-4" />
                <span>Grant &quot;✓ VERIFIED PATRON&quot; Badge</span>
              </label>

              <button type="submit" className="w-full py-3 bg-[var(--gold)] text-black font-bold uppercase tracking-widest text-[9px] rounded-xl hover:bg-white transition-colors cursor-pointer mt-2 shadow-md">
                {editingReviewItem ? "Update Review Details" : "Publish Review Live"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
