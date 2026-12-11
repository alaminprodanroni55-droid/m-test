"use client";

import type { StoreSettings } from "@/types/ecommerce";
// components/CraftsmanshipVideoBanner.tsx
// This client component renders a full-screen video banner section for showcasing
// craftsmanship and heritage content on the homepage. It supports YouTube, Vimeo,
// and direct MP4 video sources with lazy loading, intersection-based autoplay,
// data saver mode detection, and reduced motion preferences. The component
// includes a mute/unmute toggle and a call-to-action button linking to the
// about page or a custom destination.


/** Craftsmanship Video Banner Showcase */

import type { FC } from "react";
import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { Play, Volume2, VolumeX, Sparkles } from "lucide-react";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import { localizeText } from "@/lib/i18n-content";
import { MagneticButton } from "@/components/MagneticButton";
import { DEMO_CRAFTSMANSHIP } from "@/lib/demoData";

// English defaults seeded by the admin panel or demo data; treated as unset
// so the locale dictionaries apply, while genuine custom text still takes
// precedence.
const CRAFTSMANSHIP_ENGLISH_DEFAULTS: Record<string, string[]> = {
  title: ["craftsmanship & heritage", "artisanal devotion in every stitch"],
  subtitle: ["every stitch tells a story...", "european ateliers & haute savoir-faire"],
  ctaText: ["discover our artisanal roots", "discover our atelier story"],
};

const hasCustomText = (value: string | undefined, defaults: string[]): value is string =>
  !!value && !!value.trim() && !defaults.includes(value.trim().toLowerCase());

interface CraftsmanshipVideoBannerProps {
  storeSettings?: StoreSettings | null;
}

// Parses a video URL to determine the provider (YouTube, Vimeo, or direct file)
// and returns the appropriate embed URL for iframe or direct video tag usage.
function getVideoSource(url: string) {
  if (!url) return { provider: "direct", embedUrl: "", ytId: null };
  const cleanUrl = url.trim();

  // Match YouTube or YouTube Shorts URLs.
  const ytMatch = cleanUrl.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/ ]{11})/i);
  const ytShortsMatch = cleanUrl.match(/youtube\.com\/shorts\/([^"&?\/ ]{11})/i);
  const ytId = ytShortsMatch ? ytShortsMatch[1] : (ytMatch ? ytMatch[1] : null);

  if (ytId) {
    return {
      provider: "youtube",
      ytId,
      embedUrl: `https://www.youtube.com/embed/${ytId}?enablejsapi=1&autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&disablekb=1&fs=0&modestbranding=1&playsinline=1&rel=0`,
    };
  }

  // Match Vimeo URLs.
  const vimeoMatch = cleanUrl.match(/vimeo\.com\/(?:.*\/)?([0-9]+)/i);
  if (vimeoMatch && vimeoMatch[1]) {
    return {
      provider: "vimeo",
      ytId: vimeoMatch[1],
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1&muted=1&loop=1&background=1&autopause=0`,
    };
  }

  // Direct MP4 / WebM file.
  return { provider: "direct", ytId: null, embedUrl: cleanUrl };
}

// Resolve the postMessage target origin for an embedded video provider —
// never "*", matching the hero slider's embed-sync contract.
const getProviderOrigin = (provider: string): string =>
  provider === "youtube"
    ? "https://www.youtube.com"
    : provider === "vimeo"
    ? "https://player.vimeo.com"
    : window.location.origin;

export const CraftsmanshipVideoBanner: FC<CraftsmanshipVideoBannerProps> = ({
  storeSettings: propStoreSettings,
}) => {
  const { storeSettings: contextStoreSettings } = useProducts();
  const { t, language } = useTranslation();
  const storeSettings = propStoreSettings || contextStoreSettings;

  const [isMuted, setIsMuted] = useState(true);
  const [isInView, setIsInView] = useState(false);
  const [isSaveDataMode, setIsSaveDataMode] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Provides haptic feedback on supported mobile devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  // The banner only renders when the admin has explicitly configured a video
  // source — no demo film is shown in its place.
  const videoSrc = storeSettings?.craftsmanshipVideoSrc?.trim() || "";
  const posterSrc = storeSettings?.craftsmanshipPosterSrc || DEMO_CRAFTSMANSHIP.posterSrc;
  const title = localizeText(
    storeSettings,
    language,
    "craftsmanshipTitle",
    hasCustomText(
      storeSettings?.craftsmanshipTitle,
      CRAFTSMANSHIP_ENGLISH_DEFAULTS.title
    )
      ? storeSettings!.craftsmanshipTitle!.trim()
      : t("home.videoBanner.title", "Craftsmanship & Heritage")
  );
  const subtitle = localizeText(
    storeSettings,
    language,
    "craftsmanshipSubtitle",
    hasCustomText(
      storeSettings?.craftsmanshipSubtitle,
      CRAFTSMANSHIP_ENGLISH_DEFAULTS.subtitle
    )
      ? storeSettings!.craftsmanshipSubtitle!.trim()
      : t("home.videoBanner.subtitle", "Every stitch tells a story...")
  );
  const ctaText = localizeText(
    storeSettings,
    language,
    "craftsmanshipCtaText",
    hasCustomText(
      storeSettings?.craftsmanshipCtaText,
      CRAFTSMANSHIP_ENGLISH_DEFAULTS.ctaText
    )
      ? storeSettings!.craftsmanshipCtaText!.trim()
      : t("home.videoBanner.ctaText", "Discover Our Artisanal Roots")
  );
  const ctaLink = storeSettings?.craftsmanshipCtaLink || "/about";

  const videoInfo = getVideoSource(videoSrc);

  // Detect data saver mode and reduced motion preferences.
  useEffect(() => {
    if (typeof navigator !== "undefined" && "connection" in navigator) {
      const conn = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      if (conn?.saveData || conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g") {
        setIsSaveDataMode(true);
      }
    }

    if (typeof window !== "undefined") {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      setPrefersReducedMotion(mediaQuery.matches);

      const motionHandler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
      mediaQuery.addEventListener("change", motionHandler);
      return () => mediaQuery.removeEventListener("change", motionHandler);
    }
  }, []);

  // Intersection observer: play video when in view, pause when out of view.
  useEffect(() => {
    if (!sectionRef.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.15 }
    );

    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  // Synchronize video playback with the viewport visibility state.
  useEffect(() => {
    if (isSaveDataMode || prefersReducedMotion || videoError) return;

    // Control direct MP4 video tag.
    if (videoRef.current) {
      if (isInView) {
        videoRef.current.play().catch(() => {});
      } else {
        videoRef.current.pause();
      }
    }

    // Control YouTube / Vimeo iframe via postMessage.
    if (iframeRef.current && iframeRef.current.contentWindow) {
      try {
        const origin = getProviderOrigin(videoInfo.provider);
        if (videoInfo.provider === "youtube") {
          const func = isInView ? "playVideo" : "pauseVideo";
          iframeRef.current.contentWindow.postMessage(JSON.stringify({ event: "command", func, args: [] }), origin);
        } else if (videoInfo.provider === "vimeo") {
          const method = isInView ? "play" : "pause";
          iframeRef.current.contentWindow.postMessage(JSON.stringify({ method }), origin);
        }
      } catch (e) {
        console.warn("[CraftsmanshipVideoBanner] PostMessage communication notice:", e);
      }
    }
  }, [isInView, isSaveDataMode, prefersReducedMotion, videoError, videoInfo.provider]);

  // Toggles audio mute state and updates both video tag and iframe accordingly.
  const toggleAudio = () => {
    const newMuteState = !isMuted;
    setIsMuted(newMuteState);
    triggerHaptic();

    try {
      if (videoRef.current) {
        videoRef.current.muted = newMuteState;
      }

      if (iframeRef.current && iframeRef.current.contentWindow) {
        const origin = getProviderOrigin(videoInfo.provider);
        if (videoInfo.provider === "youtube") {
          const func = newMuteState ? "mute" : "unMute";
          iframeRef.current.contentWindow.postMessage(JSON.stringify({ event: "command", func, args: [] }), origin);
        } else if (videoInfo.provider === "vimeo") {
          const val = newMuteState ? 0 : 1;
          iframeRef.current.contentWindow.postMessage(JSON.stringify({ method: "setVolume", value: val }), origin);
        }
      }
    } catch (e) {
      console.warn("Audio toggle notice:", e);
    }
  };

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  if (!videoSrc) return null;

  const shouldRenderVideo = !isSaveDataMode && !prefersReducedMotion && !videoError;
  const directVideoType = videoInfo.embedUrl.toLowerCase().endsWith(".webm") ? "video/webm" : "video/mp4";

  return (
    <section
      ref={sectionRef}
      aria-label={t("home.videoBanner.ariaShowcase", "Craftsmanship & Heritage Video Showcase")}
      className="relative w-full h-[80vh] md:h-[90vh] overflow-hidden select-none bg-black font-sans text-left"
    >
      {/* Video background or fallback poster image */}
      {shouldRenderVideo ? (
        videoInfo.provider === "youtube" || videoInfo.provider === "vimeo" ? (
          <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden scale-125">
            <iframe
              ref={iframeRef}
              src={videoInfo.embedUrl}
              className="w-full h-full object-cover border-0"
              allow="autoplay; fullscreen; picture-in-picture"
              title={t("home.videoBanner.ariaVideoBackground", "Craftsmanship Video Background")}
            />
          </div>
        ) : (
          <video
            ref={videoRef}
            autoPlay
            muted={isMuted}
            loop
            playsInline
            poster={posterSrc}
            onError={() => setVideoError(true)}
            className="absolute inset-0 w-full h-full object-cover"
          >
            <source src={videoInfo.embedUrl} type={directVideoType} />
          </video>
        )
      ) : (
        /* Data saver or error fallback image */
        <div className="absolute inset-0 w-full h-full">
          <Image
            src={posterSrc}
            alt={title}
            fill
            priority
            sizes="100vw"
            className="object-cover animate-kenburns"
          />
        </div>
      )}

      {/* Dark luxury gradient overlay for text readability */}
      <div className="absolute inset-0 bg-black/55 bg-gradient-to-t from-black/85 via-black/35 to-transparent z-10 pointer-events-none" />

      {/* Text content and call-to-action button */}
      <div className="relative z-20 flex flex-col items-center justify-center h-full text-center px-6 max-w-4xl mx-auto">
        <span className="font-sans text-[10px] md:text-xs tracking-[0.35em] text-[var(--gold)] uppercase font-bold animate-fadein flex items-center gap-1.5 justify-center">
          <Sparkles size={12} className="text-[var(--gold)] animate-pulse" />
          {subtitle}
        </span>

        <h2 className="font-serif text-4xl md:text-6xl lg:text-7xl text-white font-normal leading-tight mt-4 animate-luxury-fadeup tracking-wide">
          {title}
        </h2>

        <div className="mt-8 animate-luxury-fadeup [animation-delay:0.3s]">
          {/* Magnetic button wrapper */}
          <MagneticButton strength={0.35} maxDisplacement={12}>
            <Link
              href={ctaLink}
              onClick={triggerHaptic}
              className="inline-flex items-center gap-2 px-8 py-3.5 border border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black font-sans text-xs uppercase tracking-[0.22em] font-semibold transition-all duration-500 active:scale-95 shadow-xl"
            >
              <Play size={12} className="fill-current" /> {ctaText}
            </Link>
          </MagneticButton>
        </div>
      </div>

      {/* Audio mute/unmute toggle button */}
      {shouldRenderVideo && (
        <button
          type="button"
          onClick={toggleAudio}
          className="absolute bottom-10 right-6 z-30 bg-black/70 backdrop-blur-md border border-[var(--gold)]/50 text-[var(--gold)] w-11 h-11 rounded-full flex items-center justify-center cursor-pointer hover:bg-[var(--gold)] hover:text-black transition-all duration-300 shadow-2xl active:scale-95"
          title={isMuted ? t("home.videoBanner.unmute", "Unmute Audio") : t("home.videoBanner.mute", "Mute Audio")}
          aria-label={isMuted ? t("home.videoBanner.unmute", "Unmute Audio") : t("home.videoBanner.mute", "Mute Audio")}
        >
          {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} className="animate-pulse" />}
        </button>
      )}
    </section>
  );
};

export default CraftsmanshipVideoBanner;
