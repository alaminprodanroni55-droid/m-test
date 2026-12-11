// components/admin/StatsConfigTab.tsx
// Administrative interface for managing homepage provenance statistics.
// Includes live calculations for hybrid user counting (Base Value + Real Users),
// per-locale label translations, and a per-counter hybrid flag.

"use client";

import "react";
import type { StatsConfigTabProps, AdminStatItem, StatLocalizedLabel } from "@/types/admin";
import { Sparkles, Users } from "lucide-react";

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
  setAdminStats,
}: StatsConfigTabProps) {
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

        <button
          type="button"
          onClick={handleSaveStats}
          disabled={isSavingStats}
          className="px-6 py-2.5 bg-[var(--gold)] text-black hover:bg-white text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shrink-0 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
        >
          {isSavingStats ? "Saving Metrics..." : "Save Counter Metrics"}
        </button>
      </div>

      {/* Counter configuration cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {adminStats?.map((stat: AdminStatItem, idx: number) => {
          const isHybrid = stat.hybrid === true || stat.id === "stat-1";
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
                <button
                  type="button"
                  aria-pressed={isHybrid}
                  title="Toggle Smart Hybrid (adds real registered users to the base value)"
                  onClick={() => {
                    const updated = [...adminStats];
                    updated[idx] = { ...updated[idx], hybrid: !isHybrid };
                    setAdminStats(updated);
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
                    const updated = [...adminStats];
                    updated[idx].label =
                      typeof stat.label === "object" && stat.label
                        ? { ...stat.label, en: e.target.value }
                        : e.target.value;
                    setAdminStats(updated);
                  }}
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--text)] font-semibold focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              {/* Optional per-locale label translations */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[7px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    Label (বাংলা)
                  </label>
                  <input
                    type="text"
                    value={typeof stat.label === "object" && stat.label ? stat.label.bn || "" : ""}
                    onChange={(e) => {
                      const updated = [...adminStats];
                      updated[idx].label = toLocalizedLabel(stat.label, { bn: e.target.value });
                      setAdminStats(updated);
                    }}
                    placeholder="ঐচ্ছিক"
                    className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>

                <div>
                  <label className="block text-[7px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    Label (العربية)
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={typeof stat.label === "object" && stat.label ? stat.label.ar || "" : ""}
                    onChange={(e) => {
                      const updated = [...adminStats];
                      updated[idx].label = toLocalizedLabel(stat.label, { ar: e.target.value });
                      setAdminStats(updated);
                    }}
                    placeholder="اختياري"
                    className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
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
                    const updated = [...adminStats];
                    const numVal = Math.max(0, Number(e.target.value));
                    updated[idx].value = numVal;
                    if (isHybrid) {
                      updated[idx].baseValue = numVal;
                    }
                    setAdminStats(updated);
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
                      const updated = [...adminStats];
                      updated[idx].prefix = e.target.value;
                      setAdminStats(updated);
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
                      const updated = [...adminStats];
                      updated[idx].suffix = e.target.value;
                      setAdminStats(updated);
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
