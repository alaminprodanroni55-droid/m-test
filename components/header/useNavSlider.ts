// components/header/useNavSlider.ts
// Owns the slidable desktop navigation track: scroll-capability states,
// mouse-wheel scrolling, re-measure on resize, and arrow-based sliding.

"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { triggerHaptic } from "./haptics";

export function useNavSlider(hasContent: boolean) {
  const navScrollRef = useRef<HTMLElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkNavScroll = useCallback(() => {
    const nav = navScrollRef.current;
    if (nav) {
      const { scrollLeft, scrollWidth, clientWidth } = nav;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 2);
    }
  }, []);

  useEffect(() => {
    checkNavScroll();
    const handleResize = () => checkNavScroll();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [checkNavScroll, hasContent]);

  const handleSlideNav = (direction: "left" | "right") => {
    const nav = navScrollRef.current;
    if (nav) {
      triggerHaptic();
      const distance = 180;
      const target = direction === "left" ? nav.scrollLeft - distance : nav.scrollLeft + distance;
      nav.scrollTo({ left: target, behavior: "smooth" });
      setTimeout(checkNavScroll, 300);
    }
  };

  // Mouse wheel scrolling for the navigation slider.
  useEffect(() => {
    const nav = navScrollRef.current;
    if (!nav) return;

    const handleWheel = (e: WheelEvent) => {
      if (nav.scrollWidth > nav.clientWidth) {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          nav.scrollLeft += e.deltaY;
          checkNavScroll();
        }
      }
    };

    nav.addEventListener("wheel", handleWheel, { passive: false });
    return () => nav.removeEventListener("wheel", handleWheel);
  }, [hasContent, checkNavScroll]);

  return { navScrollRef, canScrollLeft, canScrollRight, checkNavScroll, handleSlideNav };
}
