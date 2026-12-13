// components/admin/product-form/WebArSection.tsx
"use client";

import React, { useState } from "react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import { useFeedback } from "@/context/FeedbackContext";
import { uploadFile } from "./uploadFile";

// Section 10b: Web-AR model upload for Android (.glb) and iOS (.usdz).
export default function WebArSection() {
  const form = useProductFormStore();
  const { showToast } = useFeedback();

  const [isUploadingGltf, setIsUploadingGltf] = useState(false);
  const [isUploadingUsdz, setIsUploadingUsdz] = useState(false);

  // Handles uploading a GLB model for Android AR.
  const handleArGltfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingGltf(true);
    showToast("Uploading Android AR 3D Model (.glb)...", "info");

    const uploadedUrl = await uploadFile(file, "ar-models");
    if (uploadedUrl) {
      form.setField("arGltfUrlInput", uploadedUrl);
      showToast("Android GLB model uploaded successfully!", "success");
    } else {
      showToast("Failed to upload Android GLB model.", "error");
    }

    setIsUploadingGltf(false);
  };

  // Handles uploading a USDZ model for iOS AR.
  const handleArUsdzUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingUsdz(true);
    showToast("Uploading iOS AR 3D Model (.usdz)...", "info");

    const uploadedUrl = await uploadFile(file, "ar-models");
    if (uploadedUrl) {
      form.setField("arUsdzUrlInput", uploadedUrl);
      showToast("iOS USDZ model uploaded successfully!", "success");
    } else {
      showToast("Failed to upload iOS USDZ model.", "error");
    }

    setIsUploadingUsdz(false);
  };

  return (
            <div className="p-3 bg-[var(--bg)]/30 rounded-xl border border-[var(--border)]/40 space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer text-[10px] uppercase font-bold text-[var(--gold)]">
                  <input
                    type="checkbox"
                    checked={form.arEnabled}
                    onChange={(e) => form.setField("arEnabled", e.target.checked)}
                    className="accent-[var(--gold)] w-3.5 h-3.5 cursor-pointer"
                  />
                  Enable Web-AR (Augmented Reality 3D Models)
                </label>
                <span className={`text-[7px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  form.arEnabled ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                }`}>
                  {form.arEnabled ? "Shown" : "Hidden"}
                </span>
              </div>

              {form.arEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 animate-fadein pt-1">
                  <div>
                    <label className="block text-[7px] uppercase font-bold text-[var(--muted)]">Android (.glb/.gltf)</label>
                    <div className="flex gap-1 items-center">
                      <input
                        type="url"
                        value={form.arGltfUrlInput}
                        onChange={(e) => form.setField("arGltfUrlInput", e.target.value)}
                        placeholder="https://.../model.glb"
                        className="flex-1 bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px]"
                      />
                      <label className="px-2 py-1 border border-[var(--gold)]/30 text-[7px] font-bold uppercase rounded cursor-pointer shrink-0">
                        {isUploadingGltf ? "..." : "GLB"}
                        <input type="file" accept=".glb,.gltf" disabled={isUploadingGltf} onChange={handleArGltfUpload} className="hidden" />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[7px] uppercase font-bold text-[var(--muted)]">iOS (.usdz)</label>
                    <div className="flex gap-1 items-center">
                      <input
                        type="url"
                        value={form.arUsdzUrlInput}
                        onChange={(e) => form.setField("arUsdzUrlInput", e.target.value)}
                        placeholder="https://.../model.usdz"
                        className="flex-1 bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[10px]"
                      />
                      <label className="px-2 py-1 border border-[var(--gold)]/30 text-[7px] font-bold uppercase rounded cursor-pointer shrink-0">
                        {isUploadingUsdz ? "..." : "USDZ"}
                        <input type="file" accept=".usdz" disabled={isUploadingUsdz} onChange={handleArUsdzUpload} className="hidden" />
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>

  );
}
