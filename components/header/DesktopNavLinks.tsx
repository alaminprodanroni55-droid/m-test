// components/header/DesktopNavLinks.tsx
// Desktop navigation links with underline hover effects and the
// hover/click-triggered sub-menu dropdown indicators.

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import type { DynamicHeaderLink } from "./types";

interface DesktopNavLinksProps {
  links: DynamicHeaderLink[];
  activeIndex?: number;
  onOpenDropdown: (idx: number, e: React.MouseEvent<HTMLElement>) => void;
  onLeaveDropdown: () => void;
}

export default function DesktopNavLinks({ links, activeIndex, onOpenDropdown, onLeaveDropdown }: DesktopNavLinksProps) {
  const pathname = usePathname();

  return (
    <>
      {links.map((link: DynamicHeaderLink, idx: number) => {
              const hasChildren = Boolean(link.children && link.children.length > 0);
              const isDropdownActive = activeIndex === idx;

              if (hasChildren) {
                return (
                  <div
                    key={idx}
                    className="relative shrink-0 py-1"
                    onMouseEnter={(e) => onOpenDropdown(idx, e)}
                    onMouseLeave={onLeaveDropdown}
                  >
                    <button
                      type="button"
                      onClick={(e) => onOpenDropdown(idx, e)}
                      aria-haspopup="true"
                      aria-expanded={isDropdownActive}
                      className={`relative flex items-center gap-1 transition-colors cursor-pointer hover:text-[var(--gold)] ${
                        pathname === link.href ? "text-[var(--gold)] font-bold" : ""
                      }`}
                    >
                      <span>{link.label}</span>
                      <ChevronDown
                        size={11}
                        className={`transition-transform duration-300 ${
                          isDropdownActive ? "rotate-180 text-[var(--gold)]" : "text-[var(--gold)]"
                        }`}
                      />
                      <span
                        className={`absolute bottom-0 left-0 h-[1.5px] bg-[var(--gold)] transition-all duration-300 ${
                          isDropdownActive || pathname === link.href ? "w-full" : "w-0"
                        }`}
                      />
                    </button>
                  </div>
                );
              }

              return (
                <Link
                  key={idx}
                  href={link.href}
                  target={link.openInNewTab ? "_blank" : undefined}
                  rel={link.openInNewTab ? "noopener noreferrer" : undefined}
                  className={`relative py-1 shrink-0 group transition-colors truncate hover:text-[var(--gold)] ${
                    pathname === link.href ? "text-[var(--gold)] font-bold" : ""
                  }`}
                >
                  {link.label} {link.openInNewTab && "↗"}
                  <span
                    className={`absolute bottom-0 left-0 h-[1.5px] bg-[var(--gold)] transition-all duration-300 group-hover:w-full ${
                      pathname === link.href ? "w-full" : "w-0"
                    }`}
                  />
                </Link>
              );
            })}
    </>
  );
}
