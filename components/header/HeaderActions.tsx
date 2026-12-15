// components/header/HeaderActions.tsx
// Right column action cluster: language selector, theme toggle,
// search trigger (Ctrl+K), wishlist bell, and user avatar button.

"use client";

import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { Sun, Moon, Search, Heart, User } from "lucide-react";
import { useTheme } from "next-themes";
import { useCart } from "@/context/CartContext";
import { useTranslation } from "@/context/LanguageContext";
import { LanguageSelector } from "@/components/LanguageSelector";

interface HeaderActionsProps {
  mounted: boolean;
  pulseWishlist: boolean;
  displayAvatar: string | null;
}

export default function HeaderActions({ mounted, pulseWishlist, displayAvatar }: HeaderActionsProps) {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const { wishlist, setSearchOpen } = useCart();
  const { setTheme, resolvedTheme } = useTheme();

  const toggleDarkMode = (_e: React.MouseEvent<HTMLButtonElement>): void => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
  };

  return (
    <>
          <div className="hidden md:block shrink-0">
            <LanguageSelector />
          </div>

          {/* Theme toggle button */}
          {mounted && (
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={t("header.toggle_theme", "Toggle Theme")}
              className="p-1 hover:text-[var(--gold)] transition-all cursor-pointer shrink-0 active:scale-95 group"
              title={t("header.toggle_theme", "Toggle Theme")}
            >
              {resolvedTheme === "dark" ? (
                <Sun size={18} strokeWidth={2} className="text-[var(--gold)] transition-transform duration-500 group-hover:rotate-90" />
              ) : (
                <Moon size={18} strokeWidth={2} className="transition-transform duration-500 group-hover:-rotate-45" />
              )}
            </button>
          )}

          {/* Search trigger (Ctrl+K) */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label={t("header.search_store", "Search Store (Ctrl+K)")}
            className="hidden md:inline-flex p-1 hover:text-[var(--gold)] transition-colors shrink-0 cursor-pointer"
            title={t("header.search_store", "Search Store (Ctrl+K)")}
          >
            <Search size={17} strokeWidth={2} />
          </button>

          {/* Wishlist */}
          <Link
            href="/wishlist"
            aria-label={t("header.saved_wishlist", "Saved Wishlist")}
            className="relative hidden md:inline-flex p-1 hover:text-[var(--gold)] transition-colors shrink-0"
            title={t("header.saved_wishlist", "Saved Wishlist")}
          >
            <Heart size={17} strokeWidth={2} />
            {mounted && wishlist.length > 0 && (
              <span
                className={`absolute -top-1 -right-1 bg-[var(--gold)] text-black text-[8px] font-bold w-4 h-4 rounded-full flex items-center justify-center transition-transform duration-300 ${
                  pulseWishlist ? "scale-125 ring-2 ring-[var(--gold)]" : "scale-100"
                }`}
              >
                {wishlist.length}
              </span>
            )}
          </Link>

          {/* User account / avatar */}
          <Link
            href="/account"
            aria-label={session?.user?.name ? t("header.account_of", "{name}'s Account").replace("{name}", session.user.name) : t("header.my_account", "My Account")}
            className="hidden md:inline-flex p-0.5 hover:text-[var(--gold)] transition-colors shrink-0"
            title={session?.user?.name ? t("header.account_of", "{name}'s Account").replace("{name}", session.user.name) : t("header.my_account", "My Account")}
          >
            {mounted && displayAvatar ? (
              <div className="relative w-6 h-6 rounded-full overflow-hidden border border-[var(--gold)]">
                <Image
                  src={displayAvatar}
                  alt={session?.user?.name || t("header.user_avatar", "User Avatar")}
                  fill
                  sizes="24px"
                  className="object-cover"
                />
              </div>
            ) : (
              <User size={17} strokeWidth={2} />
            )}
          </Link>
    </>
  );
}
