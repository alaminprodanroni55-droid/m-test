// components/admin/product-form/RichDetailsSection.tsx
"use client";

import React, { useState } from "react";
import { X, Upload } from "lucide-react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import { useFeedback } from "@/context/FeedbackContext";
import type { RichDetailBlock } from "@/types/ecommerce";
import { uploadFile } from "./uploadFile";
import TranslationButton from "./TranslationButton";

// Section 4a: rich detail blocks (paragraph/title/bullet/image/video) editor.
export default function RichDetailsSection() {
  const form = useProductFormStore();
  const { showToast } = useFeedback();

  // State tracking active video upload for rich detail blocks
  const [isUploadingDetailVideoIdx, setIsUploadingDetailVideoIdx] = useState<number | null>(null);

  // Handles uploading an image for a rich detail block.
  const handleRichDetailImageUpload = async (blockIdx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const uploadedUrl = await uploadFile(file, "details");
    if (uploadedUrl) {
      form.updateDetailBlock(blockIdx, uploadedUrl);
      showToast("Block image uploaded!", "success");
    } else {
      showToast("Failed to upload image.", "error");
    }
  };

  // Handles video upload for rich detail blocks (MP4, WebM, MOV)
  const handleRichDetailVideoUpload = async (blockIdx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Enforce 50MB file size limit for direct video uploads
    if (file.size > 50 * 1024 * 1024) {
      showToast("Video size exceeds 50MB limit.", "error");
      return;
    }

    setIsUploadingDetailVideoIdx(blockIdx);
    showToast("Uploading product detail video...", "info");

    const uploadedUrl = await uploadFile(file, "details-videos");
    if (uploadedUrl) {
      form.updateDetailBlock(blockIdx, uploadedUrl);
      showToast("Detail video uploaded successfully!", "success");
    } else {
      showToast("Failed to upload video.", "error");
    }

    setIsUploadingDetailVideoIdx(null);
    e.target.value = "";
  };

  return (
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold">
                  Layout Details / Specs ({form.richDetails.length})
                </label>
                <div className="flex gap-1 flex-wrap items-center">
                  <TranslationButton field="richDetails" />
                  {(["title", "paragraph", "bullet", "warning", "image", "video"] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => form.addDetailBlock(type)}
                      className="text-[8px] uppercase tracking-wider text-[var(--gold)] border border-[var(--gold)]/30 px-2 py-0.5 rounded hover:bg-[var(--gold)]/10 cursor-pointer"
                    >
                      + {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2 max-h-40 overflow-y-auto no-scrollbar">
                {form.richDetails.map((block: RichDetailBlock, bIdx: number) => (
                  <div key={block.id ?? `block-${bIdx}`} className="bg-[var(--bg)]/50 border border-[var(--border)]/40 p-2.5 rounded-xl flex flex-col gap-1.5 relative">
                    <button
                      type="button"
                      onClick={() => form.setRichDetails((prev) => prev.filter((_, i) => i !== bIdx))}
                      className="absolute top-2 right-2 text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                    <span className="text-[8px] font-bold text-[var(--gold)] uppercase">
                      Block #{bIdx + 1} ({block.type})
                    </span>

                    {block.type !== "bullet" ? (
                      block.type === "image" ? (
                        <div className="flex gap-1.5 items-center">
                          <input
                            type="url"
                            value={block.content}
                            onChange={(e) => form.updateDetailBlock(bIdx, e.target.value)}
                            placeholder="Image URL"
                            className="flex-1 bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px]"
                          />
                          <label className="px-2 py-1 border border-[var(--gold)]/30 text-[8px] font-bold uppercase rounded cursor-pointer">
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleRichDetailImageUpload(bIdx, e)}
                              className="hidden"
                            />
                          </label>
                        </div>
                      ) : block.type === "video" ? (
                        <div className="space-y-2">
                          <div className="flex gap-1.5 items-center">
                            <input
                              type="url"
                              value={block.content}
                              onChange={(e) => form.updateDetailBlock(bIdx, e.target.value)}
                              placeholder="Direct MP4, YouTube, or Vimeo URL..."
                              className="flex-1 bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] font-mono text-[var(--text)]"
                            />
                            <label className="px-2 py-1 border border-[var(--gold)]/30 text-[8px] font-bold uppercase rounded cursor-pointer shrink-0 bg-[var(--bg)] flex items-center gap-1">
                              <Upload size={9} />
                              {isUploadingDetailVideoIdx === bIdx ? "..." : "Upload MP4"}
                              <input
                                type="file"
                                accept="video/mp4,video/webm,video/quicktime"
                                disabled={isUploadingDetailVideoIdx === bIdx}
                                onChange={(e) => handleRichDetailVideoUpload(bIdx, e)}
                                className="hidden"
                              />
                            </label>
                          </div>
                          {block.content && (
                            <div className="relative aspect-video w-48 rounded-xl overflow-hidden border border-[var(--border)] bg-black shadow-inner">
                              {/\.(mp4|webm|mov)(\?.*)?$/i.test(block.content) ? (
                                <video src={block.content} className="w-full h-full object-cover" muted controls />
                              ) : (
                                <iframe
                                  src={block.content.replace("watch?v=", "embed/").replace("vimeo.com/", "player.vimeo.com/video/")}
                                  sandbox="allow-scripts allow-same-origin allow-presentation"
                                  className="w-full h-full border-0 pointer-events-none"
                                  title="Video Preview"
                                />
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <textarea
                          rows={1}
                          value={block.content}
                          onChange={(e) => form.updateDetailBlock(bIdx, e.target.value)}
                          placeholder={`Enter ${block.type} text...`}
                          className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px] resize-none"
                        />
                      )
                    ) : (
                      <div className="flex flex-col gap-1">
                        {block.bullets?.map((bull, bullIdx: number) => (
                          <input
                            key={bullIdx}
                            type="text"
                            value={bull}
                            onChange={(e) => form.updateBulletItem(bIdx, bullIdx, e.target.value)}
                            placeholder={`Point ${bullIdx + 1}`}
                            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-0.5 text-[10px]"
                          />
                        ))}
                        <button
                          type="button"
                          onClick={() => form.addBulletItem(bIdx)}
                          className="text-[8px] uppercase tracking-wider text-[var(--gold)] border border-[var(--gold)]/20 w-fit px-1.5 py-0.5 rounded cursor-pointer"
                        >
                          + Point
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
  );
}
