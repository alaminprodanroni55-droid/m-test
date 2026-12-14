// components/admin/settings/CampaignTimers.tsx
// Settings accordion block 10: Flash Sale & Deal of the Day Timers.
"use client";

import React from "react";
import { Flame, Calendar, Clock } from "lucide-react";
import SettingsSection from "./SettingsSection";

interface CampaignTimersSectionProps {
  open: boolean;
  onToggle: () => void;
  flashTitle: string;
  setFlashTitle: (val: string) => void;
  flashBadge: string;
  setFlashBadge: (val: string) => void;
  flashEndDate: string;
  setFlashEndDate: (val: string) => void;
  useCustomTimer: boolean;
  setUseCustomTimer: (val: boolean) => void;
  dealBadge: string;
  setDealBadge: (val: string) => void;
  dealEndDate: string;
  setDealEndDate: (val: string) => void;
  useDealCustomTimer: boolean;
  setUseDealCustomTimer: (val: boolean) => void;
  translationsSlot?: React.ReactNode;
}

export default function CampaignTimersSection({ open, onToggle, flashTitle, setFlashTitle, flashBadge, setFlashBadge, flashEndDate, setFlashEndDate, useCustomTimer, setUseCustomTimer, dealBadge, setDealBadge, dealEndDate, setDealEndDate, useDealCustomTimer, setUseDealCustomTimer, translationsSlot }: CampaignTimersSectionProps) {
  return (
    <SettingsSection
      n={10}
      tag="Marketing Campaigns"
      title="Flash Sale & Deal of the Day Timers"
      tagClass="text-[8px] uppercase tracking-widest text-red-500 font-bold block flex items-center gap-1"
      tagIcon={<Flame size={10} />}
      open={open}
      onToggle={onToggle}
      contentClass="space-y-6"
    >
              {translationsSlot}

              {/* Flash Sale */}
              <div className="p-4 bg-[var(--bg)]/40 border border-[var(--border)] rounded-2xl space-y-4">
                <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold block border-b border-[var(--border)]/40 pb-2">
                  ⚡ Flash Sale Section Config
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1.5">
                      Main Title
                    </label>
                    <input
                      type="text"
                      value={flashTitle || "Flash Sale"}
                      onChange={(e) => setFlashTitle(e.target.value)}
                      className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-serif font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                    />
                  </div>

                  <div>
                    <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1.5">
                      Top Badge Tagline
                    </label>
                    <input
                      type="text"
                      value={flashBadge || "Limited Private Selection"}
                      onChange={(e) => setFlashBadge(e.target.value)}
                      className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-[var(--border)]/40">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold uppercase tracking-wider text-[var(--text)] select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(useCustomTimer)}
                      onChange={(e) => {
                        const isChecked = e.target.checked;
                        setUseCustomTimer(isChecked);
                        if (!isChecked) setFlashEndDate("");
                      }}
                      className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
                    />
                    Enable Custom End Date &amp; Time
                  </label>

                  {useCustomTimer ? (
                    <div className="p-3 bg-[var(--card-bg)] border border-[var(--gold)]/30 rounded-xl space-y-2 animate-fadein">
                      <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold flex items-center gap-1.5">
                        <Calendar size={12} /> Target End Date &amp; Time
                      </label>
                      <input
                        type="datetime-local"
                        value={flashEndDate || ""}
                        onChange={(e) => setFlashEndDate(e.target.value)}
                        className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs font-mono font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                      />
                    </div>
                  ) : (
                    <div className="p-3 bg-[var(--card-bg)] border border-[var(--border)]/60 rounded-xl text-[9px] text-[var(--muted)] flex items-center gap-2 font-mono">
                      <Clock size={14} className="text-[var(--gold)] shrink-0" />
                      <span>Automated 8-hour rotating countdown is active.</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Deal of Day */}
              <div className="p-4 bg-[var(--bg)]/40 border border-[var(--border)] rounded-2xl space-y-4">
                <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold block border-b border-[var(--border)]/40 pb-2">
                  🔥 Deal of the Day Section Config
                </span>

                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1.5">
                    Deal Badge
                  </label>
                  <input
                    type="text"
                    value={dealBadge || "Deal of the Day"}
                    onChange={(e) => setDealBadge(e.target.value)}
                    className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-serif font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>

                <div className="space-y-3 pt-2 border-t border-[var(--border)]/40">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold uppercase tracking-wider text-[var(--text)] select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(useDealCustomTimer)}
                      onChange={(e) => {
                        const isChecked = e.target.checked;
                        setUseDealCustomTimer(isChecked);
                        if (!isChecked) setDealEndDate("");
                      }}
                      className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
                    />
                    Enable Custom Deal End Date &amp; Time
                  </label>

                  {useDealCustomTimer ? (
                    <div className="p-3 bg-[var(--card-bg)] border border-[var(--gold)]/30 rounded-xl space-y-2 animate-fadein">
                      <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold flex items-center gap-1.5">
                        <Calendar size={12} /> Target Deal End Date &amp; Time
                      </label>
                      <input
                        type="datetime-local"
                        value={dealEndDate || ""}
                        onChange={(e) => setDealEndDate(e.target.value)}
                        className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs font-mono font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                      />
                    </div>
                  ) : (
                    <div className="p-3 bg-[var(--card-bg)] border border-[var(--border)]/60 rounded-xl text-[9px] text-[var(--muted)] flex items-center gap-2 font-mono">
                      <Clock size={14} className="text-[var(--gold)] shrink-0" />
                      <span>Countdown runs until midnight every day.</span>
                    </div>
                  )}
                </div>
              </div>
    </SettingsSection>
  );
}
