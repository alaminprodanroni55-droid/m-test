// components/admin/StatsConfigTab.tsx
// Administrative interface for managing homepage provenance statistics.
// Includes live calculations for hybrid user counting (Base Value + Real Users),
// per-locale label translations, and a per-counter hybrid flag.

"use client";

import "react";
import type { StatsConfigTabProps, AdminStatItem, StatLocalizedLabel } from "@/types/admin";
import { isHybridStat } from "@/lib/stats-config";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import { adminTranslationLanguages } from "@/lib/custom-languages";
import type { CustomLanguageConfig } from "@/lib/custom-languages";
import { Sparkles, Users, Plus, Trash2 } from "lucide-react";

// Reads the flat English text out of a plain-string or localized label.
function labelAsText(label: AdminStatItem["label"]): string {
  if (typeof label === "string") return label;
  return label?.en || "";
}

// Converts a label to its localized object form, preserving translations
// that were already entered.
function toLocalizedLabel(
  label: AdminStatItem["label"],
  patch: Partial<StatLocalizedLabel>
): StatLocalizedLabel {
  const base: StatLocalizedLabel = typeof label === "string" ? { en: label } : { ...(label || {}) };
  return { ...base, ...patch };
}

export default function StatsConfigTab({
  adminStats = [],
  handleSaveStats,
  isSavingStats,
  isStatsDirty,
  setAdminStats,
}: StatsConfigTabProps) {
  const storeSettings = useOptionalStoreSettings();
  // Label inputs are driven by the buyer's enabled translation languages —
  // the built-in bn/ar pair plus every configured custom language — so the
  // storefront's per-language resolution always has an admin entry point.
  const labelLanguages = adminTranslationLanguages(storeSettings?.languageConfig);

  // Adds a new empty counter card (the API caps the list at 50).
  const handleAddStat = () => {
    setAdminStats((prev) => [
      ...prev,
      { id: `stat-${Date.now()}`, value: 0, label: "New Counter", hybrid: false },
    ]);
  };

  // Removes a counter card entirely.
  const handleDeleteStat = (index: number) => {
    setAdminStats((prev) => prev.filter((_, idx) => idx !== index));
  };

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm text-left animate-fadein font-sans">
      {/* Header with title and action button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)]/40 pb-4 mb-6">
        <div>
          <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">
            Homepage Counter Configurator
          </span>
          <h3 className="font-serif text-lg text-[var(--text)] font-semibold flex items-center gap-2">
            <Sparkles size={18} className="text-[var(--gold)]" />
            Stats &amp; Provenance Counter Metrics
          </h3>
          <p className="text-xs text-[var(--muted)] font-light mt-1">
            Configure baseline metrics. Hybrid counters automatically add real registered users on top of the base number.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {isStatsDirty && (
            <span className="text-[10px] uppercase tracking-widest text-amber-600 font-bold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse" />
              Unsaved Changes
            </span>
          )}
          <button
            type="button"
            onClick={handleAddStat}
            disabled={adminStats.length >= 50}
            className="px-4 py-2.5 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--gold)] hover:text-black border border-[var(--gold)]/40 text-[9px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer disabled:opacity-40 active:scale-95 shadow-sm flex items-center gap-1.5"
          >
            <Plus size={12} /> Add Counter
          </button>
          <button
            type="button"
            onClick={() => void handleSaveStats()}
            disabled={isSavingStats}
            className="px-6 py-2.5 bg-[var(--gold)] text-black hover:bg-white text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shrink-0 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
          >
            {isSavingStats ? "Saving Metrics..." : "Save Counter Metrics"}
          </button>
        </div>
      </div>

      {/* Counter configuration cards */}
      {adminStats.length === 0 && (
        <div className="py-10 text-center text-xs text-[var(--muted)] font-light border border-dashed border-[var(--border)] rounded-2xl">
          No counters configured. Add a counter to show live provenance metrics on the homepage.
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {adminStats?.map((stat: AdminStatItem, idx: number) => {
          const isHybrid = isHybridStat({ id: stat.id, hybrid: stat.hybrid });
          const baseVal = Number(stat.baseValue !== undefined ? stat.baseValue : stat.value) || 0;
          const realUsers = Number(stat.realCount || 0);
          const liveTotal = baseVal + realUsers;

          return (
            <div
              key={stat.id || idx}
              className={`p-4 border rounded-2xl space-y-3 transition-all ${
                isHybrid
                  ? "border-[var(--gold)]/60 bg-[var(--gold)]/5 shadow-sm"
                  : "border-[var(--border)] bg-[var(--bg)]/40"
              }`}
            >
              <div className="flex justify-between items-center border-b border-[var(--border)]/30 pb-1.5">
                <span className="text-[9px] uppercase tracking-wider font-bold text-[var(--gold)]">
                  Counter Card #{idx + 1}
                </span>
                <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={isHybrid}
                  title="Toggle Smart Hybrid (adds real registered users to the base value)"
                  onClick={() => {
                    setAdminStats((prev) => {
                      const updated = [...prev];
                      updated[idx] = { ...updated[idx], hybrid: !isHybrid };
                      return updated;
                    });
                  }}
                  className={`flex items-center gap-1 text-[7.5px] font-mono px-2 py-0.5 rounded-full font-bold uppercase border cursor-pointer transition-all ${
                    isHybrid
                      ? "text-green-600 bg-green-500/10 border-green-500/20"
                      : "text-[var(--muted)] bg-[var(--bg)]/60 border-[var(--border)] hover:text-[var(--text)]"
                  }`}
                >
                  <Users size={9} />
                  Smart Hybrid
                </button>

                <button
                  type="button"
                  title="Delete this counter"
                  onClick={() => handleDeleteStat(idx)}
                  className="w-6 h-6 rounded-lg border border-red-500/20 text-red-500 hover:bg-red-500/10 flex items-center justify-center cursor-pointer active:scale-95"
                >
                  <Trash2 size={11} />
                </button>
                </div>
              </div>

              {/* Title / Label field (English) */}
              <div>
                <label className="block text-[7.5px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  Label / Title (EN)
                </label>
                <input
                  type="text"
                  value={labelAsText(stat.label)}
                  onChange={(e) => {
                    const next = e.target.value;
                    setAdminStats((prev) => {
                      const updated = [...prev];
                      updated[idx] = {
                        ...updated[idx],
                        label:
                          typeof updated[idx].label === "object" && updated[idx].label
                            ? { ...updated[idx].label, en: next }
                            : next,
                      };
                      return updated;
                    });
                  }}
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--text)] font-semibold focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              {/* Optional per-locale label translations — one dir-aware input
                  per enabled storefront language (bn/ar + custom languages) */}
              <div className="grid grid-cols-2 gap-2">
                {labelLanguages.map((lang: CustomLanguageConfig) => (
                  <div key={lang.code}>
                    <label className="block text-[7px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                      Label ({lang.label})
                    </label>
                    <input
                      type="text"
                      dir={lang.dir === "rtl" ? "rtl" : "ltr"}
                      value={typeof stat.label === "object" && stat.label ? stat.label[lang.code] || "" : ""}
                      onChange={(e) => {
                        const next = e.target.value;
                        setAdminStats((prev) => {
                          const updated = [...prev];
                          updated[idx] = { ...updated[idx], label: toLocalizedLabel(updated[idx].label, { [lang.code]: next }) };
                          return updated;
                        });
                      }}
                      placeholder="Optional"
                      className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                    />
                  </div>
                ))}
              </div>

              {/* Numeric input field */}
              <div>
                <label className="block text-[7.5px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  {isHybrid ? "Base Number (Admin Starting Count)" : "Target Number (Value)"}
                </label>
                <input
                  type="number"
                  min={0}
                  value={stat.value}
                  onChange={(e) => {
                    const numVal = Math.max(0, Number(e.target.value)) || 0;
                    setAdminStats((prev) => {
                      const updated = [...prev];
                      updated[idx] = {
                        ...updated[idx],
                        value: numVal,
                        ...(isHybrid ? { baseValue: numVal } : {}),
                      };
                      return updated;
                    });
                  }}
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2.5 py-1.5 text-xs font-mono font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              {/* Realtime hybrid breakdown preview */}
              {isHybrid && (
                <div className="p-2.5 bg-[var(--card-bg)] border border-[var(--gold)]/30 rounded-xl space-y-1.5 text-left text-[9px] font-sans">
                  <div className="flex justify-between items-center text-[var(--muted)]">
                    <span>Real Database Users:</span>
                    <strong className="text-green-600 font-mono font-bold">+{realUsers}</strong>
                  </div>

                  <div className="flex justify-between items-center text-[var(--text)] font-bold border-t border-[var(--border)]/40 pt-1">
                    <span>Storefront Live Total:</span>
                    <span className="font-mono text-xs text-[var(--gold)]">
                      {stat.prefix || ""}{liveTotal.toLocaleString()}{stat.suffix || ""}
                    </span>
                  </div>
                </div>
              )}

              {/* Prefix and suffix fields */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[7px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    Prefix (e.g. $)
                  </label>
                  <input
                    type="text"
                    value={stat.prefix || ""}
                    onChange={(e) => {
                      const next = e.target.value;
                      setAdminStats((prev) => {
                        const updated = [...prev];
                        updated[idx] = { ...updated[idx], prefix: next };
                        return updated;
                      });
                    }}
                    placeholder="e.g. $"
                    className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-xs text-center font-mono focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>

                <div>
                  <label className="block text-[7px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    Suffix (e.g. + / M+)
                  </label>
                  <input
                    type="text"
                    value={stat.suffix || ""}
                    onChange={(e) => {
                      const next = e.target.value;
                      setAdminStats((prev) => {
                        const updated = [...prev];
                        updated[idx] = { ...updated[idx], suffix: next };
                        return updated;
                      });
                    }}
                    placeholder="e.g. +"
                    className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-xs text-center font-mono focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
