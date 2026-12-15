// components/Header.tsx
// This component renders the main store header with a sliding navigation menu,
// dynamic logo (with light/dark mode support), search modal with fuzzy search
// and recent searches, cart preview with mini-cart popover, wishlist, user avatar,
// theme toggle, and language selector. The header supports sticky behavior with
// scroll direction detection and includes a mobile menu drawer with sub-menu
// support and accessible keyboard navigation.

"use client";

/**
 * Master Luxury Header & Sliding Navigation Engine
 * Features: Zero-Lag Instant Menu Loading (0ms), Multi-Menu Slide System,
 * Floating Dropdowns for Sub-Menus, Typo-Tolerant Search, and Mini-Cart Preview.
 */

import type { FC} from "react";
import React, { useState, useEffect, useRef, useMemo } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import { useThemeSettings } from "@/context/ThemeContext";
import { useTranslation } from "@/context/LanguageContext";
import { usePatronAvatar } from "@/hooks/usePatronAvatar";
import { localizeHeaderNav } from "@/lib/i18n-content";
import { sanitizeHeaderNav } from "@/lib/header-nav";
import NavSlider from "./header/NavSlider";
import BrandLogo from "./header/BrandLogo";
import HeaderActions from "./header/HeaderActions";
import MiniCartPopover from "./header/MiniCartPopover";
import DesktopSubmenuPopover from "./header/DesktopSubmenuPopover";
import SearchModal from "./header/SearchModal";
import MobileMenuDrawer from "./header/MobileMenuDrawer";
import type { DynamicHeaderLink } from "./header/types";

export const Header: FC = (): JSX.Element => {
  const pathname = usePathname();
  const { data: session } = useSession();

  const { totalItems, searchOpen, setSearchOpen, wishlist } = useCart();
  const { storeSettings } = useProducts();
  const { settings: themeSettings } = useThemeSettings();
  const { t, language } = useTranslation();

  const currency = storeSettings?.currencySymbol || "$";

  const [isScrolled, setIsScrolled] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Sub-menu dropdown state for desktop hover/click.
  const [activeDropdown, setActiveDropdown] = useState<{
    index: number;
    top: number;
    left: number;
  } | null>(null);
  const dropdownCloseTimer = useRef<NodeJS.Timeout | null>(null);

  const [pulseBag, setPulseBag] = useState<boolean>(false);
  const [pulseWishlist, setPulseWishlist] = useState<boolean>(false);

  const prevScrollPos = useRef<number>(0);
  const isHomePage = pathname === "/";
  const isTransparentHero = isHomePage && !isScrolled;

  const [mounted, setMounted] = useState<boolean>(false);
  const [visible, setVisible] = useState<boolean>(true);

  // localStorage can only be read after mount — reading it during the first
  // render would diverge from the server HTML and break hydration.
  const [cachedNavConfig, setCachedNavConfig] = useState<unknown>(null);

  useEffect(() => {
    setMounted(true);
    try {
      const cached = localStorage.getItem("maison_cached_settings");
      if (cached) {
        const parsedCache = JSON.parse(cached);
        if (parsedCache?.headerNavConfig) {
          setCachedNavConfig(parsedCache.headerNavConfig);
        }
      }
    } catch (_e) {}
  }, []);

  useEffect(() => {
    if (mobileMenuOpen || searchOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen, searchOpen]);

  // Shared with BottomNavigation: one /api/patron request per page load.
  const fetchedAvatar = usePatronAvatar(session?.user?.email ?? null);
  const displayAvatar = fetchedAvatar || session?.user?.image || null;

  // Clear a pending dropdown close timer so it never fires after unmount.
  useEffect(
    () => () => {
      if (dropdownCloseTimer.current) clearTimeout(dropdownCloseTimer.current);
    },
    []
  );

  useEffect(() => {
    if (wishlist.length > 0) {
      setPulseWishlist(true);
      const timer = setTimeout(() => setPulseWishlist(false), 400);
      return () => clearTimeout(timer);
    }
  }, [wishlist]);

  useEffect(() => {
    if (totalItems > 0) {
      setPulseBag(true);
      const timer = setTimeout(() => setPulseBag(false), 400);
      return () => clearTimeout(timer);
    }
  }, [totalItems]);

  // Resolve navigation links from store settings with post-mount localStorage
  // fallback for near-instant display on repeat visits.
  const allNavLinks = useMemo<DynamicHeaderLink[]>(() => {
    let rawNav = storeSettings?.headerNavConfig || cachedNavConfig;

    if (rawNav) {
      try {
        const parsed = typeof rawNav === "string" ? JSON.parse(rawNav) : rawNav;
        if (Array.isArray(parsed))
          return localizeHeaderNav(
            storeSettings,
            language,
            // Server-side sanitized on save; re-sanitized here so legacy or
            // hand-edited DB values can never inject unsafe menu entries.
            sanitizeHeaderNav(parsed) as DynamicHeaderLink[]
          );
      } catch (_error) {}
    }

    // Fallback default navigation links.
    return [
      { label: t("header.our_story", "Our Story"), href: "/about", openInNewTab: false },
      { label: t("header.journal", "Journal"), href: "/blog", openInNewTab: false },
      { label: t("header.contact", "Contact Us"), href: "/contact", openInNewTab: false },
      { label: t("header.faqs_care", "FAQs & Care"), href: "/faq", openInNewTab: false },
    ];
  }, [storeSettings, t, language, cachedNavConfig]);

  // Hide-on-scroll-down / reveal-on-scroll-up behavior.
  useEffect(() => {
    let ticking = false;

    const handleScroll = (): void => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollPos = window.scrollY || document.documentElement.scrollTop || 0;
          const maxScrollable = document.documentElement.scrollHeight - window.innerHeight;

          if (currentScrollPos < 0 || currentScrollPos > maxScrollable) {
            ticking = false;
            return;
          }

          if (currentScrollPos <= 20) {
            setIsScrolled(false);
            setVisible(true);
            prevScrollPos.current = currentScrollPos;
            ticking = false;
            return;
          }

          setIsScrolled(currentScrollPos > 40);

          if (mobileMenuOpen || searchOpen) {
            setVisible(true);
            ticking = false;
            return;
          }

          if (themeSettings.enableStickyHeader !== false) {
            const delta = currentScrollPos - prevScrollPos.current;

            if (Math.abs(delta) > 5) {
              if (delta < 0) {
                setVisible(true);
                // The popover is anchored to the viewport, so any scroll
                // leaves it misaligned — close it on either direction.
                setActiveDropdown(null);
              } else if (delta > 0 && currentScrollPos > 60) {
                setVisible(false);
                setActiveDropdown(null);
              }
              prevScrollPos.current = currentScrollPos;
            }
          } else {
            setVisible(true);
          }

          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [themeSettings.enableStickyHeader, mobileMenuOpen, searchOpen]);

  // Keyboard shortcut: Ctrl+K opens the search modal; Escape closes an open
  // desktop sub-menu popover (its links are plain Links with no own Escape
  // handling of their own).
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(!searchOpen);
      } else if (e.key === "Escape" && activeDropdown) {
        setActiveDropdown(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [searchOpen, setSearchOpen, activeDropdown]);

  const headerBgClass = isHomePage
    ? isScrolled
      ? "bg-[var(--card-bg)]/90 backdrop-blur-md shadow-sm border-b border-[var(--border)]/50"
      : "bg-transparent border-b border-white/10"
    : "bg-[var(--card-bg)]/90 backdrop-blur-md shadow-sm border-b border-[var(--border)]";

  const textClass = isHomePage && !isScrolled ? "text-white" : "text-[var(--text)]";
  const transformCls = visible ? "translate-y-0" : "-translate-y-full";

  // Sub-menu hover/click handlers with delayed close.
  const openDropdown = (idx: number, e: React.MouseEvent<HTMLElement>) => {
    if (dropdownCloseTimer.current) {
      clearTimeout(dropdownCloseTimer.current);
      dropdownCloseTimer.current = null;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    setActiveDropdown({
      index: idx,
      top: rect.bottom + 4,
      left: Math.max(10, Math.min(rect.left, window.innerWidth - 240)),
    });
  };

  const closeDropdownWithDelay = () => {
    if (dropdownCloseTimer.current) clearTimeout(dropdownCloseTimer.current);
    dropdownCloseTimer.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 200);
  };

  const cancelCloseDropdown = () => {
    if (dropdownCloseTimer.current) {
      clearTimeout(dropdownCloseTimer.current);
      dropdownCloseTimer.current = null;
    }
  };

  return (
    <>
      <a href="#main-content" className="skip-to-content">
        {t("header.skip_to_content", "Skip to main content")}
      </a>

      {/* Main Header Container */}
      <header
        style={{ willChange: "transform" }}
        className={`
          fixed top-0 left-0 right-0 h-16 md:h-20 flex items-center justify-between
          px-3 sm:px-4 md:px-6 lg:px-8 z-40 transition-transform duration-300 ease-in-out select-none
          ${transformCls} ${headerBgClass} ${textClass}
        `}
      >
        <NavSlider
          links={allNavLinks}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          activeIndex={activeDropdown?.index}
          onOpenDropdown={openDropdown}
          onLeaveDropdown={closeDropdownWithDelay}
        />

        <BrandLogo isTransparentHero={isTransparentHero} />

        {/* Right column: language, theme, search, wishlist, cart, account */}
        <div className="flex-1 min-w-0 max-w-[calc(50%-75px)] sm:max-w-[calc(50%-90px)] md:max-w-[calc(50%-100px)] lg:max-w-[calc(50%-120px)] flex items-center justify-end gap-1.5 sm:gap-2.5 md:gap-3 pl-2 shrink-0">
          <HeaderActions mounted={mounted} pulseWishlist={pulseWishlist} displayAvatar={displayAvatar} />
          <MiniCartPopover pulseBag={pulseBag} currency={currency} />
        </div>
      </header>

      <DesktopSubmenuPopover
        links={allNavLinks}
        activeDropdown={activeDropdown}
        setActiveDropdown={setActiveDropdown}
        onCancelClose={cancelCloseDropdown}
        onCloseDelayed={closeDropdownWithDelay}
      />

      <SearchModal />

      <MobileMenuDrawer
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        links={allNavLinks}
        displayAvatar={displayAvatar}
        inert={!mobileMenuOpen}
      />
    </>
  );
};

export default Header;
