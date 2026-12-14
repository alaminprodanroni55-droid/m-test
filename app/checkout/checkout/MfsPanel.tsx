// app/checkout/checkout/MfsPanel.tsx
// Mobile banking panel: admin gateway picker with 1-click copy, sender
// reference fields, and optional payment screenshot upload.
"use client";

import React, { useState } from "react";
import { Camera } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { useFeedback } from "@/context/FeedbackContext";
import { localizeText } from "@/lib/i18n-content";
import { useCheckoutStore } from "@/stores/useCheckoutStore";
import { inputClass } from "./formStyles";
import type { RichDetailBlock } from "@/types/ecommerce";
import SmartImage from "@/components/ui/SmartImage";

interface MfsPanelProps {
  triggerHaptic: () => void;
}

export default function MfsPanel({ triggerHaptic }: MfsPanelProps) {
  const { t, language } = useTranslation();
  const { showToast } = useFeedback();
  const {
    activeGateways, selectedGatewayId, setSelectedGatewayId,
    senderNumber, setSenderNumber, trxId, setTrxId,
    proofImage, setProofImage,
  } = useCheckoutStore();
  const [isUploadingProof, setIsUploadingProof] = useState(false);

  // Uploads a mobile-banking payment screenshot to storage.
  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast(t("checkout.toasts.fileTooLarge", "File size exceeds 5MB limit."), "error");
      return;
    }

    setIsUploadingProof(true);
    showToast(t("checkout.toasts.uploadingProof", "Uploading payment proof..."), "info");
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        setProofImage(result.url);
        showToast(t("checkout.toasts.proofUploaded", "Payment proof uploaded successfully."), "success");
      } else {
        showToast(t("checkout.toasts.proofFailed", "Failed to upload screenshot."), "error");
      }
    } catch {
      showToast(t("checkout.toasts.proofUploadError", "Connection error during upload."), "error");
    } finally {
      setIsUploadingProof(false);
    }
  };

  return (
                    <div className="p-4 bg-[var(--bg)]/80 border border-[var(--gold)]/30 rounded-2xl space-y-4 text-left font-sans animate-fadein shadow-sm">
                      {activeGateways.length > 0 && (
                        <div className="space-y-3">
                          <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold">
                            {t("checkout.mfs.selectGateway", "Select Payment Method ({count} Accounts Available)").replace("{count}", String(activeGateways.length))}
                          </label>
                          
                          <div className="flex gap-2 flex-wrap">
                            {activeGateways.map((gw) => {
                              const isSelected = (selectedGatewayId || activeGateways[0]?.id) === gw.id;
                              return (
                                <button
                                  key={gw.id}
                                  type="button"
                                  onClick={() => {
                                    triggerHaptic();
                                    setSelectedGatewayId(gw.id);
                                  }}
                                  className={`px-3.5 py-2 rounded-xl text-[9px] font-bold uppercase tracking-wider border transition-all cursor-pointer flex items-center gap-1.5 shadow-sm active:scale-95 ${
                                    isSelected
                                      ? "bg-[var(--gold)] text-black border-[var(--gold)] font-black scale-105"
                                      : "bg-[var(--card-bg)] text-[var(--text)]/80 border-[var(--border)] hover:border-[var(--gold)]"
                                  }`}
                                >
                                  <span>📱 {localizeText(gw, language, "name", "") || gw.name}</span>
                                  {isSelected && <span className="text-[10px]">✓</span>}
                                </button>
                              );
                            })}
                          </div>

                          {/* Selected gateway's account info + instructions.
                              Instructions may be either plain text or a
                              JSON block array (image / bullet / paragraph). */}
                          {(() => {
                            const currentGw =
                              activeGateways.find((g) => g.id === (selectedGatewayId || activeGateways[0]?.id)) ||
                              activeGateways[0];
                            if (!currentGw) return null;

                            // Per-language name and instructions overrides fall
                            // back to the English base when empty.
                            const displayName = localizeText(currentGw, language, "name", "") || currentGw.name;
                            const effectiveInstructions =
                              localizeText(currentGw, language, "instructions", "") || currentGw.instructions;

                            return (
                              <div className="p-3.5 bg-[var(--card-bg)] border border-[var(--gold)]/40 rounded-xl space-y-2.5 text-xs shadow-inner">
                                <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-2">
                                  <span className="font-bold text-[var(--text)] font-serif">{displayName}</span>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (typeof window !== "undefined") {
                                        await navigator.clipboard.writeText(currentGw.accountInfo);
                                        showToast(t("checkout.mfs.copiedToast", "Account details copied to clipboard!"), "success");
                                      }
                                    }}
                                    className="text-[8.5px] uppercase font-bold text-[var(--gold)] hover:underline flex items-center gap-1 cursor-pointer"
                                  >
                                    {t("checkout.mfs.copyDetails", "📋 Copy Details")}
                                  </button>
                                </div>

                                <div className="p-2.5 bg-[var(--bg)] rounded-lg font-mono text-[11px] font-bold text-[var(--gold)] border border-[var(--border)]/30">
                                  <span>{currentGw.accountInfo}</span>
                                </div>

                                {effectiveInstructions && (
                                  <div className="text-[10px] text-[var(--muted)] font-light leading-relaxed pt-1 space-y-1.5 border-t border-[var(--border)]/30">
                                    {(() => {
                                      try {
                                        if (effectiveInstructions.trim().startsWith("[")) {
                                          const blocks = JSON.parse(effectiveInstructions);
                                          return blocks.map((b: RichDetailBlock, bIdx: number) => {
                                            if (b.type === "image" && b.content) {
                                              return (
                                                <div key={bIdx} className="my-2 p-1.5 bg-white rounded-xl border border-[var(--border)] w-28 h-28 mx-auto shadow-sm">
                                                  <SmartImage src={b.content} alt="Payment QR Code" width={112} height={112} className="object-contain w-full h-full" />
                                                </div>
                                              );
                                            }
                                            if (b.type === "bullet" && b.bullets) {
                                              return (
                                                <ul key={bIdx} className="list-disc pl-4 space-y-0.5 text-[9.5px]">
                                                  {b.bullets.map((bull: string, bi: number) =>
                                                    bull ? <li key={bi}>{bull}</li> : null
                                                  )}
                                                </ul>
                                              );
                                            }
                                            return <p key={bIdx}>{b.content}</p>;
                                          });
                                        }
                                      } catch {}
                                      return <p>{effectiveInstructions}</p>;
                                    })()}
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]/40">
                        <div>
                          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                            {t("checkout.mfs.senderLabel", "Sender ID / Phone / Handle (Zelle / Venmo / Cash App) *")}
                          </label>
                          <input
                            type="text"
                            required
                            value={senderNumber}
                            onChange={(e) => setSenderNumber(e.target.value)}
                            placeholder={t("checkout.mfs.senderPlaceholder", "e.g. user@email.com or +1 (555) 019-2834")}
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                            {t("checkout.mfs.trxLabel", "Payment Confirmation Code / Reference *")}
                          </label>
                          <input
                            type="text"
                            required
                            value={trxId}
                            onChange={(e) => setTrxId(e.target.value.toUpperCase())}
                            placeholder={t("checkout.mfs.trxPlaceholder", "e.g. CONF-98218X or Trx ID")}
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[var(--border)]/40">
                        <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                          {t("checkout.mfs.screenshotLabel", "Attach Payment Screenshot (Optional)")}
                        </label>
                        <div className="flex items-center gap-2">
                          <label className="px-3.5 py-1.5 border border-[var(--gold)]/30 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--text)] rounded-xl cursor-pointer transition-all bg-[var(--card-bg)] flex items-center gap-1.5 shadow-sm active:scale-95">
                            <Camera size={12} className="text-[var(--gold)]" />
                            {isUploadingProof ? t("checkout.mfs.uploading", "Uploading...") : proofImage ? t("checkout.mfs.changeScreenshot", "Change Screenshot") : t("checkout.mfs.uploadScreenshot", "Upload Screenshot")}
                            <input
                              type="file"
                              accept="image/*"
                              disabled={isUploadingProof}
                              onChange={handleProofUpload}
                              className="hidden"
                            />
                          </label>
                          {proofImage && (
                            <span className="text-[9px] text-green-600 font-semibold font-mono">
                              {t("checkout.mfs.attached", "✓ Screenshot Attached")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
  );
}
