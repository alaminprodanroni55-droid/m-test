// components/admin/TrustBadgesTab.tsx
// This component provides an administrative interface for managing the universal
// trust badges that appear across the store (e.g., footer, product pages).
// Admins can configure each badge's icon, title, description, and optionally
// upload a custom logo or SVG image to replace the default icon. Changes are
// persisted via the admin settings API.

"use client";

import React, { useEffect, useState } from "react";
import { useFeedback } from "@/context/FeedbackContext";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import type { TrustBadgesTabProps } from "@/types/admin";
import type { TrustBadgeItem } from "@/types/ecommerce";
import { TRUST_BADGE_LIMITS } from "@/lib/trust-badges";
import TrustBadgeTranslationsPanel from "@/components/admin/TrustBadgeTranslationsPanel";
import { Plus, Trash2, ShieldCheck, Sparkles, Upload, Globe } from "lucide-react";

export default function TrustBadgesTab({
  adminTrustBadges = [],
  handleSaveTrustBadges,
  isSavingSettings,
  setAdminTrustBadges,
}: TrustBadgesTabProps) {
  const { showToast } = useFeedback();
  const storeSettings = useOptionalStoreSettings();
  const [isUploadingIdx, setIsUploadingIdx] = useState<number | null>(null);

  // ---- Inline badge translations: per-language [{ label, description }]
  // overrides stored under the `trustBadges` model on the shared settings
  // row. Entries merge into the base badges by order on the storefront.
  const [translationsOpen, setTranslationsOpen] = useState(false);
  const [translationsActiveLang, setTranslationsActiveLang] = useState("bn");
  const [translationDrafts, setTranslationDrafts] = useState<Record<string, string>>({});
  const [translationsEdited, setTranslationsEdited] = useState<Record<string, boolean>>({});
  const [isSavingTranslations, setIsSavingTranslations] = useState(false);

  // Seed drafts from stored overrides. Each language is seeded once —
  // already-seeded drafts and languages being edited are never clobbered.
  useEffect(() => {
    const rawTranslations = (storeSettings as { translations?: unknown } | null)?.translations;
    if (!rawTranslations) return;
    try {
      const stored = typeof rawTranslations === "string" ? JSON.parse(rawTranslations) : rawTranslations;
      if (!stored || typeof stored !== "object") return;
      setTranslationDrafts((prev) => {
        const next = { ...prev };
        Object.entries(stored as Record<string, unknown>).forEach(([lang, entry]) => {
          if (translationsEdited[lang] || next[lang]) return;
          if (!entry || typeof entry !== "object") return;
          const config = (entry as Record<string, unknown>).trustBadgesConfig;
          if (typeof config === "string" && config.trim()) next[lang] = config;
        });
        return next;
      });
    } catch {
      // Malformed stored translations — the panel just starts empty.
    }
  }, [storeSettings, translationsEdited]);

  const updateBadgeTranslationDraft = (lang: string, serialized: string) => {
    setTranslationDrafts((prev) => ({ ...prev, [lang]: serialized }));
    setTranslationsEdited((prev) => ({ ...prev, [lang]: true }));
  };

  // Saves only the edited languages; the store-setting branch of the
  // translations API merges per field, so other sections' overrides and
  // untouched languages are never wiped.
  const handleSaveBadgeTranslations = async () => {
    const editedLangs = Object.keys(translationsEdited).filter((lang) => translationsEdited[lang]);
    if (editedLangs.length === 0) {
      showToast("No translation changes to save.", "info");
      return;
    }

    setIsSavingTranslations(true);
    try {
      const results = await Promise.all(
        editedLangs.map(async (language) => {
          const res = await fetch("/api/admin/translations", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              model: "trustBadges",
              id: "store-config-default",
              language,
              values: { trustBadgesConfig: translationDrafts[language] || "" },
            }),
          });
          const body = await res.json().catch(() => null);
          return { language, ok: res.ok, translations: body?.translations };
        })
      );

      const okResults = results.filter((r) => r.ok);
      if (okResults.length === 0) {
        showToast("Failed to save trust badge translations.", "error");
        return;
      }

      // Each success carries the row's cumulative translations — reseed the
      // drafts from them so the panel reflects every saved language.
      const merged = okResults.reduce<Record<string, unknown>>(
        (acc, r) => ({
          ...acc,
          ...((r.translations as Record<string, unknown> | null | undefined) || {}),
        }),
        {}
      );
      const reseeded: Record<string, string> = {};
      Object.entries(merged).forEach(([lang, entry]) => {
        if (!entry || typeof entry !== "object") return;
        const config = (entry as Record<string, unknown>).trustBadgesConfig;
        if (typeof config === "string" && config.trim()) reseeded[lang] = config;
      });
      setTranslationDrafts(reseeded);
      setTranslationsEdited({});

      showToast(
        okResults.length === editedLangs.length
          ? "Trust badge translations saved!"
          : "Some languages failed to save.",
        okResults.length === editedLangs.length ? "success" : "error"
      );
    } catch {
      showToast("Connection error while saving trust badge translations.", "error");
    } finally {
      setIsSavingTranslations(false);
    }
  };

  const handleAddNewBadge = () => {
    const newBadge: TrustBadgeItem = {
      id: `tb-${Date.now()}`,
      iconName: "ShieldCheck",
      label: "New Trust Guarantee",
      description: "100% authentic & guaranteed",
      customLogoUrl: "",
    };
    setAdminTrustBadges([...adminTrustBadges, newBadge]);
    showToast("New trust badge added! Click 'Save Trust Badges' to publish.", "info");
  };

  const handleDeleteBadge = (idx: number) => {
    if (adminTrustBadges.length <= 1) {
      showToast("At least 1 trust badge is required.", "error");
      return;
    }
    const updated = adminTrustBadges.filter((_, i) => i !== idx);
    setAdminTrustBadges(updated);
    showToast("Badge removed.", "info");
  };

  const handleUpdateField = (idx: number, field: keyof TrustBadgeItem, value: string) => {
    setAdminTrustBadges((prev) => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: value };
      return updated;
    });
  };

  const handleImageUpload = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast("Logo size exceeds 5MB limit.", "error");
      return;
    }

    setIsUploadingIdx(idx);
    showToast("Uploading custom badge logo...", "info");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "badges");

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        handleUpdateField(idx, "customLogoUrl", result.url);
        showToast("Custom badge logo uploaded!", "success");
      } else {
        showToast("Failed to upload image.", "error");
      }
    } catch {
      showToast("Upload connection error.", "error");
    } finally {
      setIsUploadingIdx(null);
      e.target.value = "";
    }
  };

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm text-left animate-fadein font-sans select-none space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)]/40 pb-5">
        <div>
          <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5 flex items-center gap-1">
            <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
            Universal Trust &amp; Guarantee Protocol
          </span>
          <h3 className="font-serif text-lg text-[var(--text)] font-semibold flex items-center gap-2">
            <ShieldCheck size={18} className="text-[var(--gold)]" />
            Universal Store Trust Badges ({adminTrustBadges.length})
          </h3>
          <p className="text-xs text-[var(--muted)] font-light mt-1">
            Configure trust badges displayed across the footer and product pages. Add custom badges or upload custom SVG/logos.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => setTranslationsOpen((prev) => !prev)}
            className={`px-4 py-2 text-[9px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-sm active:scale-95 flex items-center gap-1.5 border ${
              translationsOpen
                ? "bg-[var(--gold)] text-black border-[var(--gold)]"
                : "bg-[var(--bg)] hover:bg-[var(--gold)]/10 text-[var(--gold)] border-[var(--gold)]/40 hover:border-[var(--gold)]"
            }`}
          >
            <Globe size={12} /> Content Translations
          </button>

          <button
            type="button"
            onClick={handleAddNewBadge}
            className="px-4 py-2 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--gold)] hover:text-black border border-[var(--gold)]/40 text-[9px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-sm active:scale-95 flex items-center gap-1"
          >
            <Plus size={12} /> Add New Badge
          </button>

          <button
            type="button"
            onClick={handleSaveTrustBadges}
            disabled={isSavingSettings}
            className="px-6 py-2.5 bg-[var(--gold)] text-black hover:bg-white text-[9.5px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
          >
            {isSavingSettings ? "Saving Badges..." : "Save Trust Badges"}
          </button>
        </div>
      </div>

      {translationsOpen && (
        <div className="space-y-3">
          <TrustBadgeTranslationsPanel
            open={translationsOpen}
            activeLang={translationsActiveLang}
            drafts={translationDrafts}
            edited={translationsEdited}
            isSaving={isSavingTranslations}
            baseBadges={adminTrustBadges.map((badge) => ({
              label: badge.label || "",
              description: badge.description || "",
            }))}
            onLangChange={setTranslationsActiveLang}
            onDraftChange={updateBadgeTranslationDraft}
            onClose={() => setTranslationsOpen(false)}
          />

          <button
            type="button"
            onClick={handleSaveBadgeTranslations}
            disabled={isSavingTranslations}
            className="px-6 py-2.5 bg-[var(--gold)] text-black hover:bg-white text-[9.5px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
          >
            {isSavingTranslations ? "Saving Translations..." : "Save Badge Translations"}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {adminTrustBadges.map((badge: TrustBadgeItem, idx: number) => (
          <div
            key={badge.id || idx}
            className="p-4 border border-[var(--border)] bg-[var(--bg)]/40 hover:border-[var(--gold)]/40 rounded-2xl space-y-3 text-left transition-all shadow-sm relative flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex justify-between items-center border-b border-[var(--border)]/30 pb-2">
                <span className="text-[9px] uppercase tracking-wider font-bold text-[var(--gold)]">
                  Badge #{idx + 1}
                </span>

                <div className="flex items-center gap-2">
                  <select
                    value={badge.iconName || "ShieldCheck"}
                    onChange={(e) => handleUpdateField(idx, "iconName", e.target.value)}
                    className="bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-2 py-1 text-xs text-[var(--gold)] font-bold focus:outline-none cursor-pointer"
                  >
                    <option value="Lock">Lock Icon</option>
                    <option value="Truck">Truck Icon</option>
                    <option value="RotateCcw">Return Icon</option>
                    <option value="ShieldCheck">Shield Icon</option>
                    <option value="Sparkles">Sparkles Icon</option>
                    <option value="Award">Award Icon</option>
                    <option value="Globe">Globe Icon</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => handleDeleteBadge(idx)}
                    className="p-1 text-red-500 hover:bg-red-500/10 border border-red-500/20 rounded-lg transition-colors cursor-pointer"
                    title="Delete Badge"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[7.5px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  Custom Logo / SVG (URL or Direct Upload)
                </label>
                <div className="flex gap-1.5 items-center">
                  <input
                    type="url"
                    value={badge.customLogoUrl || ""}
                    onChange={(e) => handleUpdateField(idx, "customLogoUrl", e.target.value)}
                    placeholder="https://.../logo.svg"
                    maxLength={TRUST_BADGE_LIMITS.customLogoUrl}
                    className="flex-1 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-2.5 py-1.5 text-xs text-[var(--text)] font-mono focus:outline-none focus:border-[var(--gold)] min-w-0"
                  />
                  <label className="px-2.5 py-1.5 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--card-bg)] flex items-center gap-1 shadow-sm active:scale-95">
                    <Upload size={10} />
                    {isUploadingIdx === idx ? "..." : "Upload"}
                    <input
                      type="file"
                      accept="image/*,.svg"
                      disabled={isUploadingIdx === idx}
                      onChange={(e) => handleImageUpload(idx, e)}
                      className="hidden"
                    />
                  </label>
                </div>

                {badge.customLogoUrl && (
                  <div className="mt-2 relative h-7 w-20 border border-[var(--border)] rounded-lg bg-black/80 p-1 flex items-center justify-center">
                    <img loading="lazy" decoding="async" src={badge.customLogoUrl} alt="Logo Preview" className="h-full w-full object-contain" />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[7.5px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  Badge Title / Headline
                </label>
                <input
                  type="text"
                  value={badge.label}
                  onChange={(e) => handleUpdateField(idx, "label", e.target.value)}
                  placeholder="e.g., Guaranteed Checkout"
                  maxLength={TRUST_BADGE_LIMITS.label}
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-semibold focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              <div>
                <label className="block text-[7.5px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  Short Description / Subtitle
                </label>
                <input
                  type="text"
                  value={badge.description || ""}
                  onChange={(e) => handleUpdateField(idx, "description", e.target.value)}
                  placeholder="e.g., 256-bit SSL encrypted"
                  maxLength={TRUST_BADGE_LIMITS.description}
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--muted)] focus:outline-none focus:border-[var(--gold)]"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
