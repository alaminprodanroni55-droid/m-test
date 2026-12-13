// components/admin/product-form/VariantCard.tsx
"use client";

import React, { useState } from "react";
import { X, Camera, Upload } from "lucide-react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import { useFeedback } from "@/context/FeedbackContext";
import type { FormVariant } from "@/types/admin";
import { uploadFile } from "./uploadFile";

interface VariantCardProps {
  variant: FormVariant;
  index: number;
}

// A single variant row: identity/price fields, multi-image upload with
// cover selection, and per-angle dedicated 4K zoom image linking.
export default function VariantCard({ variant, index }: VariantCardProps) {
  const form = useProductFormStore();
  const { showToast } = useFeedback();

  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploading4KPair, setIsUploading4KPair] = useState<string | null>(null);

  const variantImageList = variant.images && variant.images.length > 0 ? variant.images : (variant.image ? [variant.image] : []);

  // Updates are matched by the row's stable id, not a captured index — a
  // row deleted while an upload is in flight must never redirect its result
  // onto a different variant.
  const updateThisVariant = (mutate: (v: FormVariant) => FormVariant) => {
    form.setVariants((prev) => prev.map((v) => (v.id === variant.id ? mutate(v) : v)));
  };

  // Handles uploading multiple photos for this variant (color/finish).
  const handleMultiImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    const oversized = fileList.filter((f) => f.size > 15 * 1024 * 1024);
    const acceptable = fileList.filter((f) => f.size <= 15 * 1024 * 1024);

    if (oversized.length > 0) {
      showToast(`${oversized.length} file(s) exceed the 15MB limit and were skipped.`, "error");
    }
    if (acceptable.length === 0) {
      e.target.value = "";
      return;
    }

    setIsUploadingImage(true);
    showToast(`Uploading ${acceptable.length} photo(s)...`, "info");

    try {
      const results = await Promise.all(
        acceptable.map(async (file) => ({ url: await uploadFile(file, "products"), file }))
      );
      const uploadedUrls = results.map((r) => r.url).filter(Boolean) as string[];
      const failedCount = acceptable.length - uploadedUrls.length;

      if (uploadedUrls.length > 0) {
        updateThisVariant((cur) => {
          const existing = cur.images || (cur.image ? [cur.image] : []);
          const combined = Array.from(new Set([...existing, ...uploadedUrls]));

          return {
            ...cur,
            image: combined[0] || cur.image,
            images: combined,
          };
        });
        if (failedCount > 0) {
          showToast(`${uploadedUrls.length} of ${acceptable.length} photo(s) uploaded; ${failedCount} failed.`, "info");
        } else {
          showToast(`${uploadedUrls.length} photo(s) uploaded successfully!`, "success");
        }
      } else {
        showToast("Photo upload failed. Please try again.", "error");
      }
    } catch {
      showToast("Variant photo upload failed.", "error");
    } finally {
      setIsUploadingImage(false);
      e.target.value = "";
    }
  };

  // Handles uploading a dedicated 4K zoom image for a specific angle of this variant.
  const handleUpload4KForImage = async (targetImgUrl: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      showToast("4K Image exceeds 15MB limit.", "error");
      return;
    }

    const uploadKey = `${index}-${targetImgUrl}`;
    setIsUploading4KPair(uploadKey);
    showToast("Uploading 4K Ultra-HD photo...", "info");

    const uploadedUrl = await uploadFile(file, "products-zoom-hd");
    if (uploadedUrl) {
      updateThisVariant((cur) => {
        const curMap = cur.zoomMap ? { ...cur.zoomMap } : {};
        curMap[targetImgUrl] = uploadedUrl;

        return {
          ...cur,
          zoomMap: curMap,
          ...(targetImgUrl === cur.image ? { zoomImage: uploadedUrl } : {}),
        };
      });
      showToast("Dedicated 4K photo linked to this angle!", "success");
    } else {
      showToast("4K photo upload failed. Please try again.", "error");
    }

    setIsUploading4KPair(null);
    e.target.value = "";
  };

  return (
          <div
            className="bg-[var(--bg)]/50 border border-[var(--border)]/40 p-3 rounded-2xl flex flex-col gap-2.5 relative"
          >
            {form.variants.length > 1 && (
              <button
                type="button"
                onClick={() => form.setVariants((prev) => prev.filter((v) => v.id !== variant.id))}
                className="absolute top-2 right-2 text-red-500 hover:text-red-700 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}

            <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
              <div className="md:col-span-2">
                <label className="block text-[7px] uppercase tracking-wider text-[var(--muted)] font-semibold mb-0.5">
                  Color / Finish Name
                </label>
                <input
                  type="text"
                  required
                  value={variant.color}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateThisVariant((cur) => ({ ...cur, color: val }));
                  }}
                  placeholder="e.g., Carbon Black"
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] text-[var(--text)] focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-[7px] uppercase tracking-wider text-[var(--muted)] font-semibold mb-0.5">
                  Cover Image URL / Multi-Upload
                </label>
                <div className="flex gap-1.5 items-center">
                  <input
                    type="url"
                    required
                    value={variant.image}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateThisVariant((cur) => ({ ...cur, image: val }));
                    }}
                    placeholder="https://.../main.jpg"
                    className="flex-1 bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] text-[var(--text)] focus:outline-none font-mono"
                  />
                  <label className="px-2.5 py-1 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded cursor-pointer transition-all shrink-0 flex items-center gap-1">
                    <Camera size={10} />
                    {isUploadingImage ? "..." : "+ Upload Photos"}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isUploadingImage}
                      onChange={(e) => handleMultiImageUpload(e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-[7px] uppercase tracking-wider text-[var(--muted)] font-semibold mb-0.5">
                  Price ($)
                </label>
                <input
                  type="number"
                  value={variant.price}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateThisVariant((cur) => ({ ...cur, price: val === "" ? "" : Number(val) }));
                  }}
                  placeholder="Base"
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] text-[var(--text)]"
                />
              </div>

              <div>
                <label className="block text-[7px] uppercase tracking-wider text-[var(--muted)] font-semibold mb-0.5">
                  Old Price ($)
                </label>
                <input
                  type="number"
                  value={variant.oldPrice || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateThisVariant((cur) => ({ ...cur, oldPrice: val ? Number(val) : undefined }));
                  }}
                  placeholder="None"
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] text-[var(--text)]"
                />
              </div>

              <div>
                <label className="block text-[7px] uppercase tracking-wider text-[var(--muted)] font-semibold mb-0.5">
                  Stock
                </label>
                <input
                  type="number"
                  value={variant.stock}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateThisVariant((cur) => ({ ...cur, stock: val === "" ? "" : Number(val) }));
                  }}
                  placeholder="35"
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] text-[var(--text)]"
                />
              </div>
            </div>

            {/* Attached photo angles with dedicated 4K zoom uploader */}
            {variantImageList.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[var(--border)]/30">
                <span className="text-[7.5px] uppercase tracking-wider text-[var(--gold)] font-bold block">
                  Attached Photo Angles &amp; Dedicated 4K Zoom Pairs ({variantImageList.length}):
                </span>
                
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar py-1">
                  {variantImageList.map((imgUrl, imgIdx) => {
                    const has4K = Boolean(variant.zoomMap?.[imgUrl] || (imgIdx === 0 && variant.zoomImage));
                    const isUploadingThis = isUploading4KPair === `${index}-${imgUrl}`;

                    return (
                      <div
                        key={imgIdx}
                        className={`relative flex flex-col p-1.5 rounded-xl border transition-all shrink-0 w-28 bg-[var(--card-bg)] shadow-sm ${
                          imgUrl === variant.image
                            ? "border-[var(--gold)] ring-1 ring-[var(--gold)]/60 bg-[var(--gold)]/5"
                            : "border-[var(--border)]"
                        }`}
                      >
                        <div
                          className="relative aspect-[3/4] w-full rounded-lg overflow-hidden bg-black cursor-pointer"
                          title={imgUrl === variant.image ? "Cover Photo" : "Click to set as Main Cover"}
                          onClick={() => {
                            updateThisVariant((cur) => ({ ...cur, image: imgUrl }));
                          }}
                        >
                          <img loading="lazy" decoding="async" src={imgUrl} alt={`Angle ${imgIdx + 1}`} className="w-full h-full object-cover" />

                          {imgUrl === variant.image && (
                            <span className="absolute top-1 left-1 bg-[var(--gold)] text-black text-[6.5px] font-black uppercase px-1 rounded shadow-sm">
                              ★ Cover
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateThisVariant((cur) => {
                                const curList = cur.images && cur.images.length > 0 ? cur.images : (cur.image ? [cur.image] : []);
                                const filtered = curList.filter((u) => u !== imgUrl);
                                const newMap = { ...(cur.zoomMap || {}) };
                                delete newMap[imgUrl];

                                return {
                                  ...cur,
                                  images: filtered,
                                  zoomMap: newMap,
                                  image: cur.image === imgUrl ? (filtered[0] || "") : cur.image,
                                };
                              });
                            }}
                            className="absolute top-1 right-1 bg-black/80 text-red-400 hover:text-white rounded-full p-0.5 text-[8px] cursor-pointer"
                            title="Remove photo"
                          >
                            ✕
                          </button>
                        </div>

                        <div className="pt-1">
                          <label
                            className={`w-full py-1 px-1 rounded text-[7px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-all border ${
                              has4K
                                ? "bg-green-500/10 text-green-600 border-green-500/30 hover:bg-green-500/20"
                                : "bg-[var(--bg)] text-[var(--gold)] border-[var(--gold)]/30 hover:bg-[var(--gold)]/10"
                            }`}
                          >
                            <Upload size={8} />
                            <span className="truncate">
                              {isUploadingThis ? "Uploading..." : has4K ? "4K Linked ✓" : "+ Add 4K"}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={isUploadingThis}
                              onChange={(e) => handleUpload4KForImage(imgUrl, e)}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
  );
}
