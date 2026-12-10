// components/header/DesktopSubmenuPopover.tsx
// Floating sub-menu popover for desktop link children (hover bridge),
// positioned inline under the hovered nav link.

"use client";

import Link from "next/link";
import { useTranslation } from "@/context/LanguageContext";
import type { DynamicHeaderLink, NavSubLinkItem } from "./types";

interface DesktopSubmenuPopoverProps {
  links: DynamicHeaderLink[];
  activeDropdown: { index: number; top: number; left: number } | null;
  setActiveDropdown: React.Dispatch<React.SetStateAction<{ index: number; top: number; left: number } | null>>;
  onCancelClose: () => void;
  onCloseDelayed: () => void;
}

export default function DesktopSubmenuPopover({ links, activeDropdown, setActiveDropdown, onCancelClose, onCloseDelayed }: DesktopSubmenuPopoverProps) {
  const { t } = useTranslation();

  if (activeDropdown === null || !links[activeDropdown.index]?.children) return null;

  return (
        <div
          style={{
            position: "fixed",
            top: `${activeDropdown.top}px`,
            left: `${activeDropdown.left}px`,
            zIndex: 99999,
          }}
          onMouseEnter={onCancelClose}
          onMouseLeave={onCloseDelayed}
          className="w-56 bg-[var(--card-bg)] text-[var(--text)] border border-[var(--gold)]/30 rounded-2xl shadow-2xl p-2.5 animate-fadein select-none font-sans"
        >
          <div className="space-y-1 text-left">
            <span className="text-[7.5px] uppercase tracking-widest text-[var(--gold)] font-bold px-3 py-0.5 block border-b border-[var(--border)]/40 mb-1">
              {t("header.directory", "{label} Directory").replace("{label}", links[activeDropdown.index].label)}
            </span>
            {links[activeDropdown.index].children!.map((sub: NavSubLinkItem, sIdx: number) => (
              <Link
                key={sIdx}
                href={sub.href}
                target={sub.openInNewTab ? "_blank" : undefined}
                rel={sub.openInNewTab ? "noopener noreferrer" : undefined}
                onClick={() => setActiveDropdown(null)}
                className="w-full text-left px-3.5 py-2 text-[10px] font-sans font-bold uppercase tracking-wider text-[var(--text)] hover:text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl transition-all block truncate"
              >
                • {sub.label} {sub.openInNewTab && "↗"}
              </Link>
            ))}
          </div>
        </div>
  );
}
