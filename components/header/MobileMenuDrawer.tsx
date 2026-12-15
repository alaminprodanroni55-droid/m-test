// components/header/MobileMenuDrawer.tsx
// Mobile menu drawer with user status area, navigation links with
// sub-menu accordion support, language selector, and haptic feedback.

"use client";

import React, { useState, useCallback, useRef } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { X, ChevronDown, User, UserCheck } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { useProducts } from "@/context/ProductsContext";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useModalKeyboard } from "./useModalKeyboard";
import { triggerHaptic } from "./haptics";
import type { DynamicHeaderLink } from "./types";

interface MobileMenuDrawerProps {
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  links: DynamicHeaderLink[];
  displayAvatar: string | null;
  inert?: boolean;
}

export default function MobileMenuDrawer({ mobileMenuOpen, setMobileMenuOpen, links, displayAvatar, inert = false }: MobileMenuDrawerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const { t } = useTranslation();
  const { storeSettings } = useProducts();

  const [openMobileSubMenus, setOpenMobileSubMenus] = useState<Record<number, boolean>>({});
  const drawerPanelRef = useRef<HTMLDivElement>(null);

  const closeDrawer = useCallback(() => {
    setMobileMenuOpen(false);
  }, [setMobileMenuOpen]);

  useModalKeyboard(mobileMenuOpen, closeDrawer, drawerPanelRef);

  const mobileNav = (href: string, openInNewTab?: boolean) => {
    setMobileMenuOpen(false);
    triggerHaptic();
    if (openInNewTab) {
      window.open(href, "_blank", "noopener,noreferrer");
    } else {
      router.push(href);
    }
  };

  return (
      <div
        inert={inert}
        className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
          mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setMobileMenuOpen(false)}
      >
        <div
          ref={drawerPanelRef}
          className={`fixed top-0 left-0 bottom-0 w-4/5 max-w-sm bg-[var(--card-bg)] text-[var(--text)] p-6 shadow-2xl transition-transform duration-300 ease-out flex flex-col justify-between overflow-y-auto no-scrollbar select-none ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div>
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-[var(--border)]/60">
              <span className="font-serif text-lg tracking-[0.2em] uppercase font-semibold text-[var(--text)]">
                {storeSettings?.storeName || "Maison"}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="text-[var(--text)]/60 hover:text-[var(--text)] p-1.5 rounded-full bg-[var(--bg)] border border-[var(--border)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* User status area */}
            <div className="mb-6 p-3 bg-[var(--bg)]/70 border border-[var(--gold)]/30 rounded-2xl flex items-center justify-between gap-3 text-left shadow-sm">
              {session?.user ? (
                <button
                  type="button"
                  onClick={() => mobileNav("/account")}
                  className="flex items-center gap-3 min-w-0 cursor-pointer group flex-1 text-left"
                >
                  <div className="relative w-9 h-9 rounded-full overflow-hidden border-2 border-[var(--gold)] shrink-0 shadow-sm bg-[var(--card-bg)] flex items-center justify-center font-serif text-[10px] text-[var(--gold)] font-bold">
                    {displayAvatar ? (
                      <Image src={displayAvatar} alt={session.user.name || "Patron"} fill sizes="36px" className="object-cover" />
                    ) : (
                      session.user.name ? session.user.name.slice(0, 2).toUpperCase() : "PA"
                    )}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <span className="text-[7.5px] uppercase tracking-widest text-green-600 font-extrabold block flex items-center gap-1">
                      <UserCheck size={9} /> {t("header.member_active", "Member Active")}
                    </span>
                    <span className="font-serif text-xs font-bold text-[var(--text)] group-hover:text-[var(--gold)] transition-colors truncate block">
                      {session.user.name || "Valued Patron"}
                    </span>
                  </div>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => mobileNav("/account")}
                  className="flex items-center justify-between w-full cursor-pointer group text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full border border-[var(--border)] bg-[var(--card-bg)] flex items-center justify-center text-[var(--muted)] group-hover:text-[var(--gold)] group-hover:border-[var(--gold)] transition-colors">
                      <User size={15} />
                    </div>
                    <div className="text-left space-y-0.5">
                      <span className="text-[7.5px] uppercase tracking-widest text-[var(--gold)] font-bold block">
                        {t("header.private_access", "Private Access")}
                      </span>
                      <span className="text-xs font-bold text-[var(--text)] group-hover:text-[var(--gold)] transition-colors">
                        {t("header.sign_in_register", "Sign In / Register ➔")}
                      </span>
                    </div>
                  </div>
                </button>
              )}
            </div>

            {/* Mobile navigation links */}
            <nav className="flex flex-col gap-3.5 font-sans text-sm tracking-[0.18em] uppercase font-semibold text-[var(--text)] text-left">
              <button
                type="button"
                onClick={() => mobileNav("/shop")}
                className={`text-left hover:text-[var(--gold)] transition-colors py-1 ${
                  pathname === "/shop" ? "text-[var(--gold)] font-bold" : ""
                }`}
              >
                {t("header.shop", "Shop")}
              </button>

              {links.map((link, idx: number) => {
                const hasChildren = Boolean(link.children && link.children.length > 0);
                const isSubOpen = openMobileSubMenus[idx] || false;

                if (hasChildren) {
                  return (
                    <div key={idx} className="flex flex-col border-b border-[var(--border)]/20 pb-2">
                      <div className="flex justify-between items-center">
                        <button
                          type="button"
                          onClick={() => mobileNav(link.href, link.openInNewTab)}
                          className={`text-left hover:text-[var(--gold)] transition-colors ${
                            pathname === link.href ? "text-[var(--gold)]" : ""
                          }`}
                        >
                          {link.label}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic();
                            setOpenMobileSubMenus(prev => ({ ...prev, [idx]: !isSubOpen }));
                          }}
                          aria-haspopup="true"
                          aria-expanded={isSubOpen}
                          aria-label={t("header.toggle_submenu", "Toggle sub-menu")}
                          className="p-1 text-[var(--gold)] cursor-pointer"
                        >
                          <ChevronDown size={14} className={`transition-transform duration-300 ${isSubOpen ? "rotate-180" : ""}`} />
                        </button>
                      </div>

                      {isSubOpen && (
                        <div className="ml-3 pl-3 border-l-2 border-[var(--gold)]/40 mt-2 space-y-2.5 animate-fadein">
                          {link.children!.map((sub, sIdx: number) => (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={() => mobileNav(sub.href, sub.openInNewTab)}
                              className="text-left text-xs uppercase tracking-wider text-[var(--muted)] hover:text-[var(--gold)] block py-0.5"
                            >
                              • {sub.label} {sub.openInNewTab && "↗"}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => mobileNav(link.href, link.openInNewTab)}
                    className={`text-left hover:text-[var(--gold)] transition-colors py-1 ${
                      pathname === link.href ? "text-[var(--gold)]" : ""
                    }`}
                  >
                    {link.label} {link.openInNewTab && "↗"}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => mobileNav("/account")}
                className={`text-left hover:text-[var(--gold)] transition-colors py-1 ${
                  pathname === "/account" ? "text-[var(--gold)]" : ""
                }`}
              >
                {t("common.account", "Account")}
              </button>

              <button
                type="button"
                onClick={() => mobileNav("/wishlist")}
                className={`text-left hover:text-[var(--gold)] transition-colors py-1 ${
                  pathname === "/wishlist" ? "text-[var(--gold)]" : ""
                }`}
              >
                {t("common.wishlist", "Wishlist")}
              </button>
            </nav>
          </div>

          <div className="border-t border-[var(--border)] pt-5 text-left space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-[var(--muted)] uppercase tracking-wider font-bold">{t("header.language", "Language")}</span>
              <LanguageSelector />
            </div>
          </div>
        </div>
      </div>
  );
}
