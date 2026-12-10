// components/admin/settings/SettingsSection.tsx
// Accordion shell shared by every block of the store settings tab.
// Renders the numbered header row and the collapsible content wrapper.

import React from "react";
import { ChevronDown } from "lucide-react";

interface SettingsSectionProps {
  n: number;
  tag: string;
  title: string;
  tagClass?: string;
  tagIcon?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  contentClass?: string;
  children: React.ReactNode;
}

export default function SettingsSection({
  n,
  tag,
  title,
  tagClass = "text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block",
  tagIcon,
  open,
  onToggle,
  contentClass = "space-y-4",
  children,
}: SettingsSectionProps) {
  return (
    <div className="border border-[var(--border)] rounded-2xl bg-[var(--card-bg)] overflow-hidden transition-all shadow-xs">
      <button
        type="button"
        onClick={onToggle}
        className="w-full p-4.5 flex items-center justify-between bg-[var(--bg)]/40 hover:bg-[var(--gold)]/10 transition-colors text-left cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <span className="w-6 h-6 rounded-lg bg-[var(--gold)]/15 text-[var(--gold)] font-mono text-xs font-bold flex items-center justify-center shrink-0">
            {n}
          </span>
          <div>
            <span className={tagClass}>
              {tagIcon}
              {tag}
            </span>
            <h4 className="font-serif text-sm font-semibold text-[var(--text)]">
              {title}
            </h4>
          </div>
        </div>
        <ChevronDown
          size={16}
          className={`text-[var(--gold)] transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className={`p-4 sm:p-6 border-t border-[var(--border)]/40 ${contentClass} animate-fadein bg-[var(--card-bg)]`}>
          {children}
        </div>
      )}
    </div>
  );
}
