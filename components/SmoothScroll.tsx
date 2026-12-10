// components/SmoothScroll.tsx
"use client";

import React, { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

interface SmoothScrollProps {
  children: React.ReactNode;
}

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

export function SmoothScroll({ children }: SmoothScrollProps) {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const isPopStateRef = useRef<boolean>(false);
  const prevPathRef = useRef<string>(pathname);
  const isAdmin = pathname.startsWith("/admin");

  // Track browser back and forward button navigation
  useEffect(() => {
    const handlePopState = () => {
      isPopStateRef.current = true;
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Save current scroll position before leaving the route
  useEffect(() => {
    const saveCurrentScroll = () => {
      if (typeof window !== "undefined") {
        sessionStorage.setItem(`scroll_pos_${pathname}`, String(window.scrollY));
      }
    };

    window.addEventListener("scroll", saveCurrentScroll, { passive: true });
    return () => window.removeEventListener("scroll", saveCurrentScroll);
  }, [pathname]);

  // Initialize Lenis momentum engine
  useEffect(() => {
    if (isAdmin) {
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
        delete window.__lenis;
      }
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 0.85,
      touchMultiplier: 1.2,
      infinite: false,
    });

    lenisRef.current = lenis;
    window.__lenis = lenis;

    let animationFrameId: number;

    function raf(time: number) {
      lenis.raf(time);
      animationFrameId = requestAnimationFrame(raf);
    }

    animationFrameId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(animationFrameId);
      lenis.destroy();
      lenisRef.current = null;
      delete window.__lenis;
    };
  }, [isAdmin]);

  // Intelligent Scroll Restoration: Restore position on Back/Forward, scroll to top on new clicks
  useEffect(() => {
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    if (isPopStateRef.current) {
      // User pressed Browser Back/Forward: restore exact historical scroll position
      isPopStateRef.current = false;
      const savedScroll = sessionStorage.getItem(`scroll_pos_${pathname}`);

      if (savedScroll !== null) {
        const targetY = parseFloat(savedScroll);

        // Retry check to account for dynamic below-the-fold component hydration
        let attempts = 0;
        const restoreLoop = () => {
          attempts++;
          if (lenisRef.current) {
            lenisRef.current.scrollTo(targetY, { immediate: true });
          } else {
            window.scrollTo(0, targetY);
          }

          // Continue syncing for up to 300ms while async components finish rendering
          if (attempts < 6) {
            setTimeout(restoreLoop, 50);
          }
        };

        restoreLoop();
        return;
      }
    }

    // New forward link navigation: smoothly reset scroll to top
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  return <>{children}</>;
}

export default SmoothScroll;
