// components/HeroSlider.tsx
// This client component renders a full-screen hero slider with support for
// image and video slides (YouTube, Vimeo, or direct MP4). It includes
// keyboard navigation, touch swipe support, pause-on-hover, audio toggle
// for videos, and an animated progress bar. The slider fetches slides from
// the API and caches them in localStorage for faster subsequent loads.
// It also respects data saver mode and reduced motion preferences.

"use client";

/** Hero Banner & Video Carousel */
import type { FC} from "react";
import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { DEMO_HERO_SLIDES } from "@/lib/demoData";
import { ChevronLeft, ChevronRight, Volume2, VolumeX, Play } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { useProducts } from "@/context/ProductsContext";
import type { LocalizedTranslations } from "@/lib/i18n-content";
import { localizeText } from "@/lib/i18n-content";
import { MagneticButton } from "@/components/MagneticButton";

const SLIDE_DURATION = 6500;

const POSTMESSAGE_ORIGINS: Record<string, string> = {
  youtube: "https://www.youtube.com",
  vimeo: "https://player.vimeo.com",
};

export interface Slide {
  id: string;
  type: "video" | "image";
  mediaUrl: string;
  subtitle: string;
  title: string;
  ctaText: string;
  ctaLink: string;
  translations?: LocalizedTranslations;
}

interface HeroSliderProps {
  initialSlides?: Slide[];
}

// Determines the video source type (YouTube, Vimeo, or direct file)
// and returns the appropriate embed URL for iframe or video tag.
function getVideoSource(url: string) {
  if (!url) return { provider: "direct", embedUrl: "", ytId: null };
  const cleanUrl = url.trim();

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

  const vimeoMatch = cleanUrl.match(/vimeo\.com\/(?:.*\/)?([0-9]+)/i);
  if (vimeoMatch && vimeoMatch[1]) {
    return {
      provider: "vimeo",
      ytId: vimeoMatch[1],
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1&muted=1&loop=1&background=1&autopause=0`,
    };
  }

  return { provider: "direct", ytId: null, embedUrl: cleanUrl };
}

export const HeroSlider: FC<HeroSliderProps> = ({ initialSlides }): JSX.Element | null => {
  const { language, t } = useTranslation();
  const { storeSettings } = useProducts();
  const brandName = storeSettings?.storeName || "Maison";

  // Initialize slides from props (the server always provides an array — demo
  // slides on outage, an empty array when the admin intentionally emptied the
  // slider), then localStorage cache, then demo fallback.
  const [slides, setSlides] = useState<Slide[]>(() => {
    if (Array.isArray(initialSlides)) return initialSlides;
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("maison_cached_hero_slides");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed)) return parsed;
        } catch (e) {
          console.warn("[HeroSlider] Error parsing cached hero slides:", e);
        }
      }
    }
    return DEMO_HERO_SLIDES as Slide[];
  });

  const [current, setCurrent] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isSaveDataMode, setIsSaveDataMode] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  const [touchStartX, setTouchStartX] = useState<number>(0);
  const [touchEndX, setTouchEndX] = useState<number>(0);

  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const iframeRefs = useRef<(HTMLIFrameElement | null)[]>([]);
  const sliderContainerRef = useRef<HTMLElement | null>(null);

  // Provides haptic feedback on supported mobile devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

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

  // Prefetch the next slide image for smoother transitions.
  useEffect(() => {
    if (slides.length <= 1) return;
    const nextIdx = (current + 1) % slides.length;
    const nextSlide = slides[nextIdx];

    if (nextSlide && nextSlide.type === "image" && nextSlide.mediaUrl && typeof window !== "undefined") {
      const prefetchImg = new window.Image();
      prefetchImg.src = nextSlide.mediaUrl;
    }
  }, [current, slides]);

  // Sync with server-provided initial slides and cache them (an intentionally
  // emptied slider is respected — empty stays empty).
  useEffect(() => {
    if (Array.isArray(initialSlides)) {
      setSlides(initialSlides);
      if (typeof window !== "undefined") {
        localStorage.setItem("maison_cached_hero_slides", JSON.stringify(initialSlides));
      }
    }
  }, [initialSlides]);

  // Fetch live hero slides from the API (empty arrays are honored as-is).
  useEffect(() => {
    const fetchHeroSlides = async () => {
      try {
        const res = await fetch("/api/hero-slides");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setSlides(data);
            if (typeof window !== "undefined") {
              localStorage.setItem("maison_cached_hero_slides", JSON.stringify(data));
            }
          }
        }
      } catch (err) {
        console.error("Hero slides fetch error:", err);
      }
    };

    void fetchHeroSlides();
  }, []);

  const nextSlide = useCallback((): void => {
    setCurrent((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
  }, [slides.length]);

  const prevSlide = useCallback((): void => {
    setCurrent((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  }, [slides.length]);

  // Keyboard navigation and spacebar pause.
  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>): void => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      triggerHaptic();
      prevSlide();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      triggerHaptic();
      nextSlide();
    } else if (e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      setIsPaused((prev) => !prev);
      triggerHaptic();
    }
  };

  // Touch swipe handlers for mobile. touchEndX is seeded with the start
  // position so a plain tap (no movement) never registers as a swipe.
  const handleTouchStart = (e: React.TouchEvent<HTMLElement>): void => {
    setIsPaused(true);
    setTouchStartX(e.targetTouches[0].clientX);
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLElement>): void => {
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = (): void => {
    setIsPaused(false);
    if (touchStartX - touchEndX > 75) {
      triggerHaptic();
      nextSlide();
    }
    if (touchStartX - touchEndX < -75) {
      triggerHaptic();
      prevSlide();
    }
  };

  // Auto-slide timer.
  useEffect(() => {
    if (slides.length <= 1 || isPaused || prefersReducedMotion) return;

    const timer = setTimeout(() => {
      nextSlide();
    }, SLIDE_DURATION);

    return () => clearTimeout(timer);
  }, [current, slides.length, isPaused, prefersReducedMotion, nextSlide]);

  // Sends a command to an embedded player using its real origin
  // (never "*", so no data leaks to other origins).
  const postToEmbed = (iframe: HTMLIFrameElement | null, provider: string, payload: object): void => {
    const origin = POSTMESSAGE_ORIGINS[provider];
    if (!iframe?.contentWindow || !origin) return;
    try {
      iframe.contentWindow.postMessage(JSON.stringify(payload), origin);
    } catch (e) {
      console.warn("Embed postMessage notice:", e);
    }
  };

  // Audio toggle handler for video slides.
  const toggleAudio = () => {
    const newMuteState = !isMuted;
    setIsMuted(newMuteState);
    triggerHaptic();

    const activeSlide = slides[current];
    if (!activeSlide || activeSlide.type !== "video") return;

    const videoInfo = getVideoSource(activeSlide.mediaUrl);

    const directVid = videoRefs.current[current];
    if (directVid) {
      directVid.muted = newMuteState;
    }

    const iframe = iframeRefs.current[current];
    if (iframe && iframe.contentWindow) {
      if (videoInfo.provider === "youtube") {
        postToEmbed(iframe, "youtube", { event: "command", func: newMuteState ? "mute" : "unMute", args: [] });
      } else if (videoInfo.provider === "vimeo") {
        postToEmbed(iframe, "vimeo", { method: "setVolume", value: newMuteState ? 0 : 1 });
      }
    }
  };

  // Video play/pause synchronization — direct <video> elements are paused and
  // embedded players receive play/pause commands so only the active slide's
  // video runs in the background.
  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      if (video) {
        if (idx === current && !isSaveDataMode) {
          video.muted = isMuted;
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    });

    iframeRefs.current.forEach((iframe, idx) => {
      const slide = slides[idx];
      if (!slide || slide.type !== "video") return;
      const info = getVideoSource(slide.mediaUrl);
      if (info.provider !== "youtube" && info.provider !== "vimeo") return;
      const isPlaying = idx === current && !isSaveDataMode;
      if (info.provider === "youtube") {
        postToEmbed(iframe, "youtube", { event: "command", func: isPlaying ? "playVideo" : "pauseVideo", args: [] });
      } else {
        postToEmbed(iframe, "vimeo", { method: isPlaying ? "play" : "pause" });
      }
    });
  }, [current, isMuted, isSaveDataMode, slides]);

  // An intentionally emptied slider renders nothing — honest, not stale.
  if (slides.length === 0) return null;

  const activeSlide = slides[current] || slides[0];

  return (
    <section
      ref={sliderContainerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      aria-label={t("hero.sliderAria", "{brand} Hero Slider Showcase").replace("{brand}", brandName)}
      className="relative w-full h-[100dvh] md:h-[80vh] lg:h-[85vh] bg-black overflow-hidden select-none font-sans focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/50"
    >
      {slides.map((slide, index) => {
        const isActive = index === current;
        const videoInfo = slide.type === "video" ? getVideoSource(slide.mediaUrl) : null;
        const shouldPlayVideo = slide.type === "video" && !isSaveDataMode;

        return (
          <div
            key={slide.id || index}
            className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out ${
              isActive ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
            }`}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-transparent z-10 pointer-events-none" />

            {shouldPlayVideo && videoInfo ? (
              videoInfo.provider === "youtube" || videoInfo.provider === "vimeo" ? (
                <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden scale-125">
                  <iframe
                    ref={(el) => {
                      iframeRefs.current[index] = el;
                    }}
                    src={videoInfo.embedUrl}
                    className="w-full h-full object-cover border-0"
                    allow="autoplay; fullscreen; picture-in-picture"
                    title={`Hero Video Slide ${index + 1}`}
                  />
                </div>
              ) : (
                <video
                  ref={(el) => {
                    videoRefs.current[index] = el;
                  }}
                  src={videoInfo.embedUrl}
                  autoPlay
                  muted={isMuted}
                  playsInline
                  loop
                  className={`w-full h-full object-cover origin-center ${
                    isActive && !prefersReducedMotion ? "animate-kenburns" : ""
                  }`}
                />
              )
            ) : slide.type === "video" ? (
              /* Data-saver fallback: a video URL is never fed to <Image> —
                 show an honest static panel instead of a broken frame. */
              <div className="absolute inset-0 bg-gradient-to-br from-stone-950 via-black to-stone-950 flex items-center justify-center">
                <div className="flex flex-col items-center gap-3 text-center px-6">
                  <div className="w-14 h-14 rounded-full border border-[var(--gold)]/40 bg-black/50 backdrop-blur-md flex items-center justify-center">
                    <Play size={20} className="text-[var(--gold)]" />
                  </div>
                  <span className="text-[9px] uppercase tracking-[0.3em] text-[var(--muted)] font-bold">
                    {t("hero.dataSaverVideo", "Video hidden to save data")}
                  </span>
                </div>
              </div>
            ) : (
              <div className={`relative w-full h-full ${isActive && !prefersReducedMotion ? "animate-kenburns" : ""}`}>
                <Image
                  src={slide.mediaUrl}
                  alt={slide.title}
                  fill
                  priority={index === 0}
                  fetchPriority={index === 0 ? "high" : "auto"}
                  sizes="100vw"
                  className="object-cover"
                />
              </div>
            )}

            <div
              key={current}
              className="absolute inset-x-0 bottom-32 md:bottom-24 lg:bottom-28 px-6 md:px-16 lg:px-24 z-20 flex flex-col justify-end max-w-4xl text-left animate-fadein"
            >
              <span className="font-sans text-[10px] md:text-xs tracking-[0.35em] text-[var(--gold)] uppercase font-semibold animate-luxury-fadeup [animation-delay:0.2s]">
                {localizeText(slide, language, "subtitle", slide.subtitle)}
              </span>
              <div className="luxe-hairline w-14 mt-4 animate-luxury-fadeup [animation-delay:0.3s]" />
              <h1 className="font-serif text-3xl md:text-5xl lg:text-6xl text-white font-normal leading-[1.15] mt-4 whitespace-pre-line animate-luxury-fadeup [animation-delay:0.4s] tracking-[0.01em]">
                {localizeText(slide, language, "title", slide.title)}
              </h1>
              <div className="mt-6 md:mt-8">
                {/* Magnetic luxury button attraction */}
                <MagneticButton strength={0.3} maxDisplacement={14}>
                  <Link
                    href={slide.ctaLink || "/shop"}
                    onClick={triggerHaptic}
                    className="inline-block px-7 py-3 md:px-9 md:py-4 border border-white/60 text-white text-[10px] md:text-xs uppercase tracking-[0.22em] hover:bg-[var(--gold)] hover:border-[var(--gold)] hover:text-black transition-all duration-500 font-semibold animate-luxury-fadeup [animation-delay:0.6s] shadow-luxe-sm active:scale-95"
                  >
                    {localizeText(slide, language, "ctaText", slide.ctaText || "Explore Collection")}
                  </Link>
                </MagneticButton>
              </div>
            </div>
          </div>
        );
      })}

      {/* Audio toggle button for video slides */}
      {activeSlide.type === "video" && !isSaveDataMode && (
        <button
          type="button"
          onClick={toggleAudio}
          className="absolute bottom-28 right-5 md:bottom-12 md:right-12 z-40 bg-black/70 backdrop-blur-md border border-[var(--gold)]/50 text-[var(--gold)] w-10 h-10 md:w-11 md:h-11 rounded-full flex items-center justify-center cursor-pointer hover:bg-[var(--gold)] hover:text-black transition-all duration-300 shadow-xl active:scale-95"
          aria-label={isMuted ? t("hero.unmuteAria", "Unmute video audio") : t("hero.muteAria", "Mute video audio")}
          title={isMuted ? t("hero.unmuteTitle", "Unmute Audio") : t("hero.muteTitle", "Mute Audio")}
        >
          {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} className="animate-pulse" />}
        </button>
      )}

      {/* Resume auto-play button when paused */}
      {isPaused && (
        <button
          type="button"
          onClick={() => setIsPaused(false)}
          className="absolute top-24 left-6 md:top-28 md:left-12 z-30 flex items-center gap-1.5 bg-black/70 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-[var(--gold)]/40 text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold animate-fadein cursor-pointer hover:bg-[var(--gold)] hover:text-black transition-colors"
        >
          <Play size={10} /> {t("hero.resumeAutoPlay", "Resume Auto-Play")}
        </button>
      )}

      {/* Arrow navigation controls (hidden on mobile) */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              prevSlide();
            }}
            className="hidden md:flex absolute top-1/2 -translate-y-1/2 left-4 md:left-8 z-30 bg-black/35 backdrop-blur-sm border border-white/15 text-white hover:text-[var(--gold)] hover:border-[var(--gold)] w-9 h-9 md:w-11 md:h-11 rounded-full items-center justify-center cursor-pointer transition-all active:scale-95"
            aria-label={t("hero.prevSlideAria", "Previous slide (Left Arrow)")}
          >
            <ChevronLeft size={16} />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              nextSlide();
            }}
            className="hidden md:flex absolute top-1/2 -translate-y-1/2 right-4 md:right-8 z-30 bg-black/35 backdrop-blur-sm border border-white/15 text-white hover:text-[var(--gold)] hover:border-[var(--gold)] w-9 h-9 md:w-11 md:h-11 rounded-full items-center justify-center cursor-pointer transition-all active:scale-95"
            aria-label={t("hero.nextSlideAria", "Next slide (Right Arrow)")}
          >
            <ChevronRight size={16} />
          </button>

          {/* Slide counter */}
          <div className="absolute top-24 right-6 md:top-28 md:right-12 lg:right-20 z-30 text-white/60 font-sans text-xs tracking-widest font-semibold font-mono">
            <span className="text-[var(--gold)] font-bold">{String(current + 1).padStart(2, "0")}</span> / {String(slides.length).padStart(2, "0")}
          </div>
        </>
      )}

      {/* Animated progress bar */}
      <div className="absolute bottom-16 md:bottom-0 left-0 right-0 w-full h-[2.5px] bg-white/10 z-30">
        <div
          key={current}
          style={{
            animationDuration: `${SLIDE_DURATION}ms`,
            animationPlayState: isPaused || prefersReducedMotion ? "paused" : "running",
          }}
          className="h-full bg-[var(--gold)] animate-progress-bar shadow-[0_0_8px_var(--gold-glow-strong)]"
        />
      </div>
    </section>
  );
};

export default HeroSlider;
