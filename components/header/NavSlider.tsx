// components/header/NavSlider.tsx
// Left column of the header: mobile menu trigger, slidable navigation track
// with MegaMenu, custom links, and slide arrows.

"use client";

import { Menu, ChevronLeft, ChevronRight, Grid } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { MegaMenu } from "@/components/MegaMenu";
import { useNavSlider } from "./useNavSlider";
import DesktopNavLinks from "./DesktopNavLinks";
import type { DynamicHeaderLink } from "./types";

interface NavSliderProps {
  links: DynamicHeaderLink[];
  onOpenMobileMenu: () => void;
  activeIndex?: number;
  onOpenDropdown: (idx: number, e: React.MouseEvent<HTMLElement>) => void;
  onLeaveDropdown: () => void;
}

export default function NavSlider({ links, onOpenMobileMenu, activeIndex, onOpenDropdown, onLeaveDropdown }: NavSliderProps) {
  const { t } = useTranslation();
  const { navScrollRef, canScrollLeft, canScrollRight, checkNavScroll, handleSlideNav } = useNavSlider(links.length > 0);

  return (
        <div className="flex-1 min-w-0 max-w-[calc(50%-75px)] sm:max-w-[calc(50%-90px)] md:max-w-[calc(50%-100px)] lg:max-w-[calc(50%-120px)] flex items-center relative overflow-hidden pr-2">
          
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="md:hidden p-1.5 -ml-1 text-[var(--text)] hover:text-[var(--gold)] transition-colors cursor-pointer shrink-0"
            aria-label={t("header.open_mobile_menu", "Open mobile navigation menu")}
          >
            <Menu size={22} />
          </button>

          {/* Left slide arrow */}
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => handleSlideNav("left")}
              className="hidden md:flex absolute left-0 z-20 w-6 h-6 rounded-full bg-[var(--card-bg)]/90 border border-[var(--gold)]/40 text-[var(--gold)] items-center justify-center shadow-md cursor-pointer hover:scale-110 active:scale-95 transition-all"
              aria-label={t("header.slide_menu_left", "Slide menu left")}
            >
              <ChevronLeft size={14} />
            </button>
          )}

          {/* Slidable navigation track */}
          <nav
            ref={navScrollRef}
            onScroll={checkNavScroll}
            className="hidden md:flex items-center gap-4 lg:gap-5 font-sans text-[10.5px] lg:text-[11px] tracking-[0.1em] uppercase font-semibold whitespace-nowrap overflow-x-auto no-scrollbar scroll-smooth w-full py-2 px-1"
            aria-label={t("header.main_navigation", "Main Navigation")}
          >
            {/* Mega menu for shop categories */}
            <div className="shrink-0">
              <MegaMenu triggerLabel={t("header.shop", "Shop")} triggerIcon={<Grid size={13} />} />
            </div>

            {/* Custom navigation links from store settings */}
            <DesktopNavLinks
              links={links}
              activeIndex={activeIndex}
              onOpenDropdown={onOpenDropdown}
              onLeaveDropdown={onLeaveDropdown}
            />
          </nav>

          {/* Right slide arrow */}
          {canScrollRight && (
            <button
              type="button"
              onClick={() => handleSlideNav("right")}
              className="hidden md:flex absolute right-0 z-20 w-6 h-6 rounded-full bg-[var(--card-bg)]/90 border border-[var(--gold)]/40 text-[var(--gold)] items-center justify-center shadow-md cursor-pointer hover:scale-110 active:scale-95 transition-all"
              aria-label={t("header.slide_menu_right", "Slide menu right")}
            >
              <ChevronRight size={14} />
            </button>
          )}
        </div>
  );
}
