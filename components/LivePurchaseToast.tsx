// components/LivePurchaseToast.tsx
// This client component implements a real-time social proof toast notification
// that displays recent purchases from the store. It supports both "real" mode
// (fetching actual recent orders from the API) and "demo" mode (using configured
// names and cities). The toast automatically rotates through purchases at a
// configurable interval, pauses on hover, and is dismissible. It is rendered
// via React Portal to appear above all other content.

"use client";

import type { FC } from "react";
import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useProducts } from "@/context/ProductsContext";
import { useCart } from "@/context/CartContext";
import { useTranslation } from "@/context/LanguageContext";
import { parseOrderDetails } from "@/lib/orderParser";

interface ToastData {
  name: string;
  city: string;
  time: string;
  productTitle: string;
  productImage: string;
  productId: number;
}

// Calculates a human-readable relative time (e.g., "5m ago") from a date.
function formatRelativeTimeAgo(dateString: string | Date | undefined, t: (path: string, fallback?: string) => string): string {
  if (!dateString) return t("lpt.recentlyPurchased", "Recently Purchased");
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return t("lpt.recentlyPurchased", "Recently Purchased");

  const diffInMs = Date.now() - date.getTime();
  const diffInSecs = Math.floor(diffInMs / 1000);
  const diffInMins = Math.floor(diffInSecs / 60);
  const diffInHours = Math.floor(diffInMins / 60);
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInSecs < 60) return t("lpt.justNow", "Just now");
  if (diffInMins < 60) return t("lpt.minsAgo", "{count}m ago").replace("{count}", String(diffInMins));
  if (diffInHours < 24) return t("lpt.hoursAgo", "{count}h ago").replace("{count}", String(diffInHours));
  if (diffInDays < 7) return t("lpt.daysAgo", "{count}d ago").replace("{count}", String(diffInDays));
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

interface RealOrderRow {
  id?: number;
  patronName?: string;
  city?: string;
  total?: number;
  items?: string;
  date?: string;
  createdAt?: string;
}

export const LivePurchaseToast: FC = () => {
  const pathname = usePathname();
  const { products, storeSettings } = useProducts();
  const { hideBottomNav } = useCart();
  const { t } = useTranslation();

  const [mounted, setMounted] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastData, setToastData] = useState<ToastData | null>(null);
  const [realOrders, setRealOrders] = useState<RealOrderRow[]>([]);
  const [_isHovered, setIsHovered] = useState(false);

  const hideTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Provides haptic feedback on supported mobile devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(12);
      } catch {}
    }
  }, []);

  // Read settings from store configuration.
  const isEnabled = storeSettings?.enableSocialToast !== false;
  const toastMode = storeSettings?.socialToastMode || "real";
  const toastIntervalSec = Math.max(5, storeSettings?.socialToastInterval || 15);

  // Fallback names and cities for demo mode.
  const customNames = useMemo(() => {
    const raw = storeSettings?.socialToastNames;
    if (raw && raw.trim()) {
      return raw.split(",").map((s) => s.trim()).filter(Boolean);
    }
    return ["Rahat", "Tanvir", "Sofia", "James", "Sarah", "Amina", "Liam", "Isabella", "Marcus"];
  }, [storeSettings?.socialToastNames]);

  const customCities = useMemo(() => {
    const raw = storeSettings?.socialToastCities;
    if (raw && raw.trim()) {
      return raw.split(",").map((s) => s.trim()).filter(Boolean);
    }
    return ["Dhaka", "Chittagong", "New York", "London", "Paris", "Sylhet", "Tokyo", "Dubai"];
  }, [storeSettings?.socialToastCities]);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch real orders once when in "real" mode.
  useEffect(() => {
    if (!isEnabled || toastMode !== "real") return;

    fetch("/api/recent-purchases")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setRealOrders(data);
        }
      })
      .catch(() => {});
  }, [isEnabled, toastMode]);

  // Main loop: schedules the toast display at the configured interval.
  useEffect(() => {
    if (!isEnabled || !mounted || !products || products.length === 0) return;

    // Do not show toasts on admin or checkout pages.
    if (pathname.startsWith("/admin") || pathname.startsWith("/checkout")) return;

    const triggerNextToast = () => {
      // Real mode: use actual recent orders if available.
      if (toastMode === "real" && realOrders.length > 0) {
        const randomOrder = realOrders[Math.floor(Math.random() * realOrders.length)];
        const { parsedList } = parseOrderDetails(randomOrder.items || "", products);
        const matchedItem = parsedList[0];

        if (matchedItem && matchedItem.product) {
          setToastData({
            name: randomOrder.patronName || t("lpt.valuedPatron", "Valued Patron"),
            city: randomOrder.city || "Dhaka",
            time: formatRelativeTimeAgo(randomOrder.date, t),
            productTitle: matchedItem.product.title,
            productImage: matchedItem.product.image,
            productId: matchedItem.product.id,
          });
          setShowToast(true);
          triggerHaptic();

          if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
          hideTimerRef.current = setTimeout(() => {
            setShowToast(false);
          }, 5500);
          return;
        }
      }

      // Demo mode fallback: use configured names and cities.
      const times = [
        t("lpt.justNow", "Just now"),
        t("lpt.minsAgo", "{count}m ago").replace("{count}", "2"),
        t("lpt.minsAgo", "{count}m ago").replace("{count}", "5"),
        t("lpt.minsAgo", "{count}m ago").replace("{count}", "12"),
        t("lpt.minsAgo", "{count}m ago").replace("{count}", "24"),
      ];
      const randomProduct = products[Math.floor(Math.random() * products.length)];
      const randomName = customNames[Math.floor(Math.random() * customNames.length)];
      const randomCity = customCities[Math.floor(Math.random() * customCities.length)];

      if (randomProduct) {
        setToastData({
          name: randomName,
          city: randomCity,
          time: times[Math.floor(Math.random() * times.length)],
          productTitle: randomProduct.title,
          productImage: randomProduct.image,
          productId: randomProduct.id,
        });
        setShowToast(true);
        triggerHaptic();

        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        hideTimerRef.current = setTimeout(() => {
          setShowToast(false);
        }, 5500);
      }
    };

    // Show the first toast after a short delay.
    const initialDelay = setTimeout(triggerNextToast, 3500);
    const interval = setInterval(triggerNextToast, toastIntervalSec * 1000);

    return () => {
      clearTimeout(initialDelay);
      clearInterval(interval);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [
    isEnabled,
    mounted,
    products,
    realOrders,
    toastMode,
    toastIntervalSec,
    customNames,
    customCities,
    pathname,
    triggerHaptic,
    t,
  ]);

  // Pause the auto-hide timer when the user hovers over the toast.
  const handleMouseEnter = () => {
    setIsHovered(true);
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      setShowToast(false);
    }, 2500);
  };

  // Early return if the feature is disabled, not mounted, or no data to show.
  if (!isEnabled || !mounted || !showToast || !toastData || typeof document === "undefined") {
    return null;
  }

  // Do not render on admin or checkout pages.
  if (pathname.startsWith("/admin") || pathname.startsWith("/checkout")) return null;

  // Render the toast using React Portal.
  return createPortal(
    <aside
      role="status"
      aria-live="polite"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleMouseEnter}
      onTouchEnd={handleMouseLeave}
      className={`fixed left-3 sm:left-4 md:left-6 max-w-[280px] sm:max-w-xs bg-[var(--card-bg)]/95 backdrop-blur-md border border-[var(--gold)]/45 p-3 rounded-2xl shadow-[0_10px_35px_rgba(0,0,0,0.18)] flex items-center gap-3 animate-slidein pointer-events-auto transition-all duration-300 hover:border-[var(--gold)] group z-[99998] select-none ${
        hideBottomNav ? "bottom-6" : "bottom-20 md:bottom-8"
      }`}
    >
      {/* Product thumbnail */}
      <Link
        href={`/product/${toastData.productId}`}
        onClick={triggerHaptic}
        className="relative w-11 h-14 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] shrink-0 shadow-sm block group-hover:scale-105 transition-transform duration-300"
      >
        <Image
          src={toastData.productImage}
          alt={toastData.productTitle}
          fill
          sizes="44px"
          className="object-cover"
          draggable={false}
        />
      </Link>

      {/* Text information */}
      <div className="flex flex-col text-left font-sans text-[10px] leading-relaxed pr-2 min-w-0 flex-1">
        <span className="text-[var(--gold)] font-bold uppercase tracking-widest text-[7.5px] flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          {toastMode === "real" ? t("lpt.realtimeBadge", "Realtime Purchase") : t("lpt.verifiedBadge", "Verified Purchase")}
        </span>

        <Link
          href={`/product/${toastData.productId}`}
          onClick={triggerHaptic}
          className="text-[var(--text)] mt-0.5 font-light truncate block hover:text-[var(--gold)] transition-colors"
        >
          <strong>{toastData.name}</strong> {t("lpt.from", "from")} <b>{toastData.city}</b>
        </Link>

        <span className="text-[8px] text-[var(--muted)] font-mono block truncate">
          {toastData.productTitle} &bull; {toastData.time}
        </span>
      </div>

      {/* Dismiss button */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          triggerHaptic();
          setShowToast(false);
        }}
        className="text-[var(--muted)] hover:text-[var(--text)] cursor-pointer p-1 rounded-full hover:bg-[var(--bg)] transition-colors shrink-0 -mt-5 -mr-1"
        aria-label={t("lpt.dismissAria", "Dismiss purchase notification")}
        title={t("lpt.dismiss", "Dismiss")}
      >
        <X size={12} />
      </button>
    </aside>,
    document.body
  );
};

export default LivePurchaseToast;
