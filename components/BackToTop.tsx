// components/BackToTop.tsx
// This client component renders a floating "Back to Top" button that appears
// after the user scrolls past a certain threshold (350px). It uses smooth
// scrolling to return to the top of the page. The visibility and appearance
// are controlled by the global theme settings (enableBackToTop flag) and
// the current scroll position. The button is styled with a gold border and
// a hover effect that inverts the colors for better interaction feedback.

"use client";

import { useState, useEffect } from "react";
import { ArrowUp } from "lucide-react";
import { useThemeSettings } from "@/context/ThemeContext";
import { useTranslation } from "@/context/LanguageContext";

export function BackToTop() {
  const { settings } = useThemeSettings();
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);

  // Listens for scroll events to toggle the button's visibility.
  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 350) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener("scroll", toggleVisibility, { passive: true });
    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  // Smoothly scrolls the window back to the top.
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // If the feature is disabled in theme settings or the button is not visible, return null.
  if (!settings.enableBackToTop || !isVisible) return null;

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label={t("common.backToTopAria", "Back to top")}
      className="fixed bottom-36 right-4 md:bottom-8 md:right-8 z-40 w-10 h-10 md:w-11 md:h-11 bg-[var(--card-bg)] text-[var(--gold)] border border-[var(--gold)]/40 hover:border-[var(--gold)] hover:bg-[var(--gold)] hover:text-black rounded-full shadow-2xl flex items-center justify-center cursor-pointer transition-all duration-300 hover:scale-110 active:scale-95 animate-fadein"
    >
      <ArrowUp size={18} />
    </button>
  );
}
