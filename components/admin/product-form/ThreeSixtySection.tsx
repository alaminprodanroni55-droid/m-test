// components/admin/product-form/ThreeSixtySection.tsx
"use client";

import React, { useState } from "react";
import { Upload } from "lucide-react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import { useFeedback } from "@/context/FeedbackContext";
import { uploadFile } from "./uploadFile";

// Section 10a: 360-degree interactive viewer frames with batch upload.
export default function ThreeSixtySection() {
  const form = useProductFormStore();
  const { showToast } = useFeedback();

  const [isUploading360Frames, setIsUploading360Frames] = useState(false);

  // Handles batch uploading frames for the 360-degree viewer. Failures are
  // never silent: skipped oversize files, partial batches, and full failures
  // each surface their own toast.
  const handle360BatchFrameUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

    setIsUploading360Frames(true);
    showToast(`Uploading ${acceptable.length} 360° frames...`, "info");

    try {
      const results = await Promise.all(
        acceptable.map((file) => uploadFile(file, "360"))
      );
      const uploadedUrls = results.filter(Boolean) as string[];
      const failedCount = acceptable.length - uploadedUrls.length;

      if (uploadedUrls.length > 0) {
        const existingUrls = form.threeSixtyInput
          ? form.threeSixtyInput.split(",").map((s) => s.trim()).filter(Boolean)
          : [];
        const combined = Array.from(new Set([...existingUrls, ...uploadedUrls]));
        form.setField("threeSixtyInput", combined.join(", "));
        if (failedCount > 0) {
          showToast(`${uploadedUrls.length} of ${acceptable.length} 360° frame(s) attached; ${failedCount} failed.`, "info");
        } else {
          showToast(`${uploadedUrls.length} 360° frame(s) attached!`, "success");
        }
      } else {
        showToast("360° frame upload failed. Please try again.", "error");
      }
    } finally {
      setIsUploading360Frames(false);
      e.target.value = "";
    }
  };

  // A single frame cannot spin — warn live while the admin edits.
  const frameCount = form.threeSixtyInput
    ? form.threeSixtyInput.split(",").map((s) => s.trim()).filter(Boolean).length
    : 0;
  const framesInsufficient = form.threeSixtyEnabled && frameCount < 2;

  return (
            <div className="p-3 bg-[var(--bg)]/30 rounded-xl border border-[var(--border)]/40 space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer text-[10px] uppercase font-bold text-[var(--gold)]">
                  <input
                    type="checkbox"
                    checked={form.threeSixtyEnabled}
                    onChange={(e) => form.setField("threeSixtyEnabled", e.target.checked)}
                    className="accent-[var(--gold)] w-3.5 h-3.5 cursor-pointer"
                  />
                  Enable 360° Interactive Studio View
                </label>
                <span className={`text-[7px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  framesInsufficient ? "bg-red-500/10 text-red-500" : form.threeSixtyEnabled ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                }`}>
                  {framesInsufficient ? "Needs 2+ frames" : form.threeSixtyEnabled ? "Shown" : "Hidden"}
                </span>
              </div>

              {framesInsufficient && (
                <p className="text-[8px] font-bold uppercase tracking-wider text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-2 py-1.5">
                  At least 2 image frames are required to save with 360° enabled.
                </p>
              )}

              {form.threeSixtyEnabled && (
                <div className="animate-fadein space-y-2 pt-1">
                  <div className="flex justify-between items-center">
                    <label className="block text-[7px] uppercase font-bold text-[var(--muted)]">
                      360° Image Frame URLs (Comma-separated or Batch Upload)
                    </label>

                    <label className="px-2.5 py-1 bg-[var(--card-bg)] border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[7.5px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-lg cursor-pointer transition-all flex items-center gap-1">
                      <Upload size={9} />
                      {isUploading360Frames ? "Uploading..." : "Batch Upload 360° Frames"}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={isUploading360Frames}
                        onChange={handle360BatchFrameUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <textarea
                    rows={2}
                    value={form.threeSixtyInput}
                    onChange={(e) => form.setField("threeSixtyInput", e.target.value)}
                    placeholder="https://.../angle1.jpg, https://.../angle2.jpg"
                    className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-xs resize-none font-mono text-[var(--text)]"
                  />

                  {form.threeSixtyInput && (
                    <div className="flex gap-1 overflow-x-auto no-scrollbar py-1">
                      {form.threeSixtyInput.split(",").map((s) => s.trim()).filter(Boolean).map((fUrl, fIdx) => (
                        <div key={fIdx} className="relative w-7 h-7 rounded border border-[var(--border)] bg-black shrink-0 overflow-hidden">
                          <img loading="lazy" decoding="async" src={fUrl} alt={`Frame ${fIdx + 1}`} className="w-full h-full object-contain" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

  );
}
