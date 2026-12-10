
// components/PressLogosSection.tsx
// This client component renders a horizontal strip of press partner logos.
// It supports an infinite marquee animation (with pause on hover and a play/pause
// button) for accessibility and visual appeal, and falls back to a static grid
// when reduced motion is preferred or there are fewer than three logos.
// The component fetches press logos from the API and caches them in localStorage
// for faster subsequent loads.

"use client";

/** Featured Press & Media Partners Strip */

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { ExternalLink, Sparkles, Pause, Play } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { DEMO_PRESS_LOGOS } from "@/lib/demoData";

export interface PressLogoItem {
  id: string;
  name: string;
  logoUrl?: string | null;
  linkUrl?: string | null;
}

interface PressLogosSectionProps {
  title?: string;
  enableMarquee?: boolean;
  initialLogos?: PressLogoItem[];
  speedSeconds?: number;
}

export function PressLogosSection({
  title = "Featured In & Official Partners",
  enableMarquee = true,
  initialLogos,
  speedSeconds = 28,
}: PressLogosSectionProps) {
  const { dir, t } = useTranslation();
  const isRTL = dir === "rtl";

  // Initialize press logos from props, localStorage cache, or fallback.
  const [logos, setLogos] = useState<PressLogoItem[]>(() => {
    if (initialLogos && initialLogos.length > 0) return initialLogos;
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("maison_cached_press_logos");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        } catch (e) {
          console.warn("[PressLogosSection] Error parsing cached press logos:", e);
        }
      }
    }
    return DEMO_PRESS_LOGOS as PressLogoItem[];
  });

  const [isLoading, setIsLoading] = useState<boolean>(() => {
    if (initialLogos && initialLogos.length > 0) return false;
    if (typeof window !== "undefined" && localStorage.getItem("maison_cached_press_logos")) return false;
    return true;
  });

  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Provides haptic feedback on supported mobile devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  // Detect reduced motion preference for WCAG 2.2.2 compliance.
  useEffect(() => {
    if (typeof window !== "undefined") {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      setPrefersReducedMotion(mq.matches);

      const motionHandler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
      mq.addEventListener("change", motionHandler);
      return () => mq.removeEventListener("change", motionHandler);
    }
  }, []);

  // Sync with server-provided initial data and cache it.
  useEffect(() => {
    if (initialLogos && initialLogos.length > 0) {
      setLogos(initialLogos);
      if (typeof window !== "undefined") {
        localStorage.setItem("maison_cached_press_logos", JSON.stringify(initialLogos));
      }
      setIsLoading(false);
    }
  }, [initialLogos]);

  // Background fetch to keep press logos data fresh.
  useEffect(() => {
    const fetchPressLogos = async () => {
      try {
        const res = await fetch("/api/press-logos");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setLogos(data);
            if (typeof window !== "undefined") {
              localStorage.setItem("maison_cached_press_logos", JSON.stringify(data));
            }
          }
        }
      } catch (err) {
        console.error("Press logos fetch error:", err);
      } finally {
        setIsLoading(false);
      }
    };

    void fetchPressLogos();
  }, []);

  // Marks an image as broken so the component falls back to text.
  const handleImageError = (id: string) => {
    setBrokenImages((prev) => ({ ...prev, [id]: true }));
  };

  if (isLoading && logos.length === 0) {
    return (
      <section className="border-t border-[var(--border)]/40 bg-[var(--card-bg)]/20 py-10 w-full animate-pulse select-none font-sans">
        <div className={`max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16 text-center`}>
          <div className="h-3 w-40 bg-[var(--border)]/50 rounded-full mx-auto mb-6" />
          <div className="flex justify-center items-center gap-10 opacity-30">
            <div className="h-8 w-28 bg-[var(--border)] rounded-xl" />
            <div className="h-8 w-28 bg-[var(--border)] rounded-xl" />
            <div className="h-8 w-28 bg-[var(--border)] rounded-xl" />
            <div className="h-8 w-28 bg-[var(--border)] rounded-xl" />
          </div>
        </div>
      </section>
    );
  }

  if (logos.length === 0) return null;

  // Renders a single press logo: either an image or a text fallback.
  const renderSingleLogo = (item: PressLogoItem, keySuffix: string, isClone: boolean = false) => {
    const isImage = Boolean(item.logoUrl) && !brokenImages[item.id];

    const content = isImage ? (
      <div className="relative h-7 w-24 sm:h-9 sm:w-32 md:h-10 md:w-36 transition-all duration-300 hover:scale-105 shrink-0 flex items-center justify-center">
        <Image
          src={item.logoUrl!}
          alt={item.name}
          fill
          sizes="144px"
          onError={() => handleImageError(item.id)}
          className="object-contain filter grayscale opacity-60 dark:invert dark:opacity-80 hover:grayscale-0 hover:opacity-100 dark:hover:invert-0 transition-all duration-500"
        />
      </div>
    ) : (
      <span className="font-serif text-xs sm:text-sm md:text-base font-bold tracking-[0.3em] uppercase text-[var(--text)]/70 hover:text-[var(--gold)] transition-colors flex items-center gap-1 shrink-0 whitespace-nowrap">
        {item.name}
        {item.linkUrl && <ExternalLink size={9} className="opacity-40" />}
      </span>
    );

    if (item.linkUrl) {
      return (
        <a
          key={`${item.id}-${keySuffix}`}
          href={item.linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={triggerHaptic}
          tabIndex={isClone ? -1 : 0}
          aria-hidden={isClone ? "true" : undefined}
          className="group flex items-center shrink-0 px-5 sm:px-8 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--gold)] rounded-lg py-1"
          title={`Read feature on ${item.name}`}
        >
          {content}
        </a>
      );
    }

    return (
      <div
        key={`${item.id}-${keySuffix}`}
        aria-hidden={isClone ? "true" : undefined}
        className="shrink-0 px-5 sm:px-8 py-1"
      >
        {content}
      </div>
    );
  };

  // Marquee is enabled when there are at least 3 logos and reduced motion is not preferred.
  const isMarqueeActive = enableMarquee && logos.length >= 3 && !prefersReducedMotion;

  return (
    <section className="border-t border-[var(--border)]/40 bg-[var(--card-bg)]/20 py-10 md:py-14 w-full overflow-hidden select-none font-sans relative">
      {/* Direction- and speed-aware keyframe animations for the marquee */}
      <style>{`
        @keyframes pressMarqueeLTR {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-33.333%); }
        }
        @keyframes pressMarqueeRTL {
          0% { transform: translateX(0%); }
          100% { transform: translateX(33.333%); }
        }
        .animate-press-marquee {
          display: flex;
          width: max-content;
          animation: ${isRTL ? "pressMarqueeRTL" : "pressMarqueeLTR"} ${speedSeconds}s linear infinite;
        }
        .animate-press-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>

      <div className={`max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16 text-center`}>
        {/* Section header with play/pause control */}
        <div className="flex items-center justify-center gap-2 mb-6 sm:mb-8">
          <span className="font-sans text-[8.5px] sm:text-[9px] tracking-[0.4em] text-[var(--gold)] uppercase font-bold flex items-center gap-1.5">
            <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
            {t("press.title", title)}
          </span>

          {isMarqueeActive && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic();
                setIsPaused((prev) => !prev);
              }}
              className="text-[var(--muted)] hover:text-[var(--gold)] p-1 rounded-full border border-transparent hover:border-[var(--border)] transition-all cursor-pointer ml-1 active:scale-95"
              aria-label={isPaused ? "Resume press partners animation" : "Pause press partners animation"}
              title={isPaused ? "Play" : "Pause"}
            >
              {isPaused ? <Play size={10} /> : <Pause size={10} />}
            </button>
          )}
        </div>

        {/* Hybrid mode: triple-track marquee or static grid */}
        {isMarqueeActive ? (
          <div
            className="relative w-full overflow-hidden"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={() => setIsPaused(true)}
            onTouchEnd={() => setIsPaused(false)}
          >
            {/* Faded glass masks on both sides for a smooth edge effect */}
            <div className="absolute left-0 top-0 bottom-0 w-12 sm:w-24 bg-gradient-to-r from-[var(--bg)] via-[var(--bg)]/80 to-transparent z-10 pointer-events-none" />
            <div className="absolute right-0 top-0 bottom-0 w-12 sm:w-24 bg-gradient-to-l from-[var(--bg)] via-[var(--bg)]/80 to-transparent z-10 pointer-events-none" />

            <div
              style={{ animationPlayState: isPaused ? "paused" : "running" }}
              className="animate-press-marquee flex items-center py-2"
            >
              {/* Track 1: original set (visible to screen readers) */}
              <div className="flex items-center">
                {logos.map((item) => renderSingleLogo(item, "orig", false))}
              </div>

              {/* Track 2: first clone (aria-hidden to avoid duplication for screen readers) */}
              <div className="flex items-center" aria-hidden="true">
                {logos.map((item) => renderSingleLogo(item, "clone-1", true))}
              </div>

              {/* Track 3: second clone (ensures seamless infinite loop) */}
              <div className="flex items-center" aria-hidden="true">
                {logos.map((item) => renderSingleLogo(item, "clone-2", true))}
              </div>
            </div>
          </div>
        ) : (
          /* Static grid fallback for reduced motion or small logo sets */
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 md:gap-14 opacity-75 hover:opacity-100 transition-opacity duration-500 py-2">
            {logos.map((item) => renderSingleLogo(item, "static", false))}
          </div>
        )}
      </div>
    </section>
  );
}

export default PressLogosSection;
