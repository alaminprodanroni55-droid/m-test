// components/BottomNavigation.tsx
// This client component renders the mobile bottom navigation bar with
// links to the home page, search, shopping cart, wishlist, and user account.
// It displays live badge counts for cart items and wishlist items, and shows
// the user's avatar (if available) in the account tab. The bar includes
// haptic feedback on supported devices and responds to cart open/close events.

"use client";

import type { FC} from "react";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Home, Heart, Search, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useTranslation } from "@/context/LanguageContext";

interface BadgeProps {
  count: number;
  showBadge: boolean;
}

// Memoized badge component with a pulsing animation for live counters.
const Badge: FC<BadgeProps> = ({ count, showBadge }): JSX.Element | null => {
  if (!showBadge || count <= 0) return null;
  return (
    <span className="absolute -top-1 -right-1 bg-[var(--gold)] text-black text-[8px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-pulse shadow-sm font-mono select-none">
      {count > 99 ? "99+" : count}
    </span>
  );
};

export const BottomNavigation: FC = (): JSX.Element => {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { totalItems, setCartOpen, setSearchOpen, wishlist, hideBottomNav } = useCart();
  const { t } = useTranslation();

  // State for the live user avatar fetched from the patron API.
  const [userAvatar, setUserAvatar] = useState<string | null>(null);

  // Provides haptic feedback on mobile devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  // Fetch the user's avatar when the session changes or on mount.
  useEffect(() => {
    const fetchLiveAvatar = async () => {
      try {
        const res = await fetch("/api/patron");
        if (res.ok) {
          const data = await res.json();
          if (data.image) setUserAvatar(data.image);
        }
      } catch (e) {
        console.warn("[BottomNavigation] Failed to fetch user avatar:", e);
      }
    };

    void fetchLiveAvatar();

    // Listen for avatar update events from profile changes.
    const handleAvatarUpdate = () => fetchLiveAvatar();
    window.addEventListener("user-avatar-updated", handleAvatarUpdate);
    return () => window.removeEventListener("user-avatar-updated", handleAvatarUpdate);
  }, [session]);

  const displayAvatar = userAvatar || session?.user?.image || null;

  const isActive = (path: string): boolean => pathname === path;
  const activeClass = (active: boolean): string =>
    active ? "text-[var(--gold)] font-bold scale-105" : "text-[var(--text)]/65 hover:text-[var(--text)]";

  return (
    <nav
      role="navigation"
      aria-label="Mobile Application Navigation"
      style={{
        paddingBottom: "max(0.4rem, env(safe-area-inset-bottom, 0px))",
        minHeight: "calc(3.85rem + env(safe-area-inset-bottom, 0px))",
      }}
      className={`fixed bottom-0 left-0 right-0 bg-[var(--card-bg)]/90 backdrop-blur-lg border-t border-[var(--border)]/60 z-40 flex items-center justify-around px-2 md:hidden transition-all duration-500 ease-in-out select-none shadow-[0_-8px_25px_rgba(0,0,0,0.08)] ${
        hideBottomNav ? "translate-y-full opacity-0 pointer-events-none" : "translate-y-0 opacity-100"
      }`}
    >
      {/* Home tab */}
      <Link
        href="/"
        onClick={triggerHaptic}
        className={`flex flex-col items-center justify-center gap-1 w-14 h-12 transition-all duration-300 active:scale-90 ${activeClass(
          isActive("/")
        )}`}
        aria-label="Home"
      >
        <Home size={18} />
        <span className="text-[8.5px] font-sans font-semibold tracking-wider uppercase truncate max-w-full">
          {t("common.home", "Home")}
        </span>
      </Link>

      {/* Search trigger */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic();
          setSearchOpen(true);
        }}
        className="flex flex-col items-center justify-center gap-1 w-14 h-12 text-[var(--text)]/65 hover:text-[var(--gold)] active:scale-90 transition-all cursor-pointer"
        aria-label="Open global search dialog"
      >
        <Search size={18} />
        <span className="text-[8.5px] font-sans font-semibold tracking-wider uppercase truncate max-w-full">
          {t("common.search_tab", "Search")}
        </span>
      </button>

      {/* Cart drawer trigger with badge */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic();
          setCartOpen(true);
        }}
        className="relative flex flex-col items-center justify-center gap-1 w-14 h-12 text-[var(--text)]/65 hover:text-[var(--gold)] active:scale-90 transition-all cursor-pointer"
        aria-label={`Open shopping cart containing ${totalItems} items`}
      >
        <div className="relative">
          <ShoppingBag size={18} />
          <Badge count={totalItems} showBadge={totalItems > 0} />
        </div>
        <span className="text-[8.5px] font-sans font-semibold tracking-wider uppercase truncate max-w-full">
          {t("common.cart", "Cart")}
        </span>
      </button>

      {/* Wishlist tab with badge */}
      <Link
        href="/wishlist"
        onClick={triggerHaptic}
        className={`relative flex flex-col items-center justify-center gap-1 w-14 h-12 transition-all duration-300 active:scale-90 ${activeClass(
          isActive("/wishlist")
        )}`}
        aria-label={`View wishlist containing ${wishlist.length} items`}
      >
        <div className="relative">
          <Heart size={18} />
          <Badge count={wishlist.length} showBadge={wishlist.length > 0} />
        </div>
        <span className="text-[8.5px] font-sans font-semibold tracking-wider uppercase truncate max-w-full">
          {t("common.wishlist", "Wish")}
        </span>
      </Link>

      {/* User account tab with live avatar */}
      <Link
        href="/account"
        onClick={triggerHaptic}
        className={`flex flex-col items-center justify-center gap-1 w-14 h-12 transition-all duration-300 active:scale-90 ${activeClass(
          isActive("/account")
        )}`}
        aria-label="View member profile and orders"
      >
        {displayAvatar ? (
          <div className="relative w-5 h-5 rounded-full overflow-hidden border border-[var(--gold)] shadow-sm shrink-0">
            <Image
              src={displayAvatar}
              alt={session?.user?.name || "User Profile Avatar"}
              fill
              sizes="20px"
              className="object-cover block"
            />
          </div>
        ) : (
          <User size={18} />
        )}
        <span className="text-[8.5px] font-sans font-semibold tracking-wider uppercase truncate max-w-full">
          {t("common.account", "Account")}
        </span>
      </Link>
    </nav>
  );
};

export default BottomNavigation;
