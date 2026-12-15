// components/TestimonialsSection.tsx
// Displays a carousel of client testimonials with support for photo and video attachments.
// Features mouse drag scrolling, keyboard navigation, and a lightbox for media previews.

"use client";

import type { FC } from "react";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { canUseNextImage } from "@/lib/remote-image";
import { Star, Quote, CheckCircle2, Camera, Video, X, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import { KineticTitle } from "@/components/KineticTitle";
import { useModalKeyboard } from "@/components/header/useModalKeyboard";

export interface TestimonialItem {
  id: string;
  name: string;
  title?: string;
  avatar?: string;
  quote: string;
  rating: number;
  image?: string;
  video?: string;
  verified: boolean;
}

interface TestimonialsSectionProps {
  initialTestimonials?: TestimonialItem[];
  title?: string;
  subtitle?: string;
}

// Renders a video or image inside the lightbox modal based on the media type and URL.
function renderUniversalMedia(
  media: { type: "image" | "video"; url: string },
  translate: (path: string, fallback?: string) => string
) {
  if (media.type === "image") {
    return (
      <div className="relative w-full h-[75vh]">
        {canUseNextImage(media.url) ? (
          <Image
            src={media.url}
            alt={translate("home.testimonials.attachmentPreviewAlt", "Review attachment preview")}
            fill
            className="object-contain rounded-2xl shadow-2xl"
            sizes="100vw"
          />
        ) : (
          <img
            src={media.url}
            alt={translate("home.testimonials.attachmentPreviewAlt", "Review attachment preview")}
            className="absolute inset-0 w-full h-full object-contain rounded-2xl shadow-2xl"
            loading="lazy"
            decoding="async"
          />
        )}
      </div>
    );
  }

  const cleanUrl = media.url.trim();
  const isDirectFile =
    /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(cleanUrl) ||
    cleanUrl.includes("supabase.co/storage") ||
    cleanUrl.includes("res.cloudinary.com");

  if (isDirectFile) {
    return (
      <video
        src={cleanUrl}
        controls
        autoPlay
        playsInline
        className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl border border-white/10"
      />
    );
  }

  const ytMatch = cleanUrl.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/ ]{11})/i);
  const ytShortsMatch = cleanUrl.match(/youtube\.com\/shorts\/([^"&?\/ ]{11})/i);
  const ytId = ytShortsMatch ? ytShortsMatch[1] : ytMatch ? ytMatch[1] : null;

  if (ytId) {
    return (
      <iframe
        src={`https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1`}
        className="w-full h-[75vh] max-w-3xl rounded-2xl border border-white/10 shadow-2xl"
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        title={translate("home.testimonials.youtubeReviewTitle", "YouTube Video Review")}
      />
    );
  }

  const vimeoMatch = cleanUrl.match(/vimeo\.com\/(?:.*\/)?([0-9]+)/i);
  if (vimeoMatch && vimeoMatch[1]) {
    return (
      <iframe
        src={`https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`}
        className="w-full h-[75vh] max-w-3xl rounded-2xl border border-white/10 shadow-2xl"
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        title={translate("home.testimonials.vimeoReviewTitle", "Vimeo Video Review")}
      />
    );
  }

  return (
    <video
      src={cleanUrl}
      controls
      autoPlay
      playsInline
      className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl border border-white/10"
    />
  );
}

export const TestimonialsSection: FC<TestimonialsSectionProps> = ({
  initialTestimonials,
  title,
  subtitle,
}) => {
  const { storeSettings } = useProducts();
  const { t } = useTranslation();
  const brandName = storeSettings?.storeName || "Maison";

  const [isClient, setIsClient] = useState(false);

  // Initializes testimonials from server-provided props only — no fabricated
  // defaults; the live API fetch fills in configured stories after mount.
  const [stories, setStories] = useState<TestimonialItem[]>(() =>
    initialTestimonials && initialTestimonials.length > 0 ? initialTestimonials : []
  );

  const [isLoading, setIsLoading] = useState<boolean>(
    () => !initialTestimonials || initialTestimonials.length === 0
  );

  const [activeMedia, setActiveMedia] = useState<{ type: "image" | "video"; url: string } | null>(null);
  const lightboxRef = useRef<HTMLDivElement | null>(null);

  // Mouse drag scrolling state.
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const startXRef = useRef<number>(0);
  const scrollLeftRef = useRef<number>(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Triggers a subtle haptic feedback on compatible devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Shared lightbox keyboard behavior: Escape closes and Tab stays trapped.
  useModalKeyboard(!!activeMedia, () => setActiveMedia(null), lightboxRef);

  // Sync with initial props.
  useEffect(() => {
    if (initialTestimonials && initialTestimonials.length > 0) {
      setStories(initialTestimonials);
      setIsLoading(false);
    }
  }, [initialTestimonials]);

  // Fetch live testimonials from API.
  useEffect(() => {
    const fetchTestimonials = async () => {
      try {
        const res = await fetch("/api/testimonials");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setStories(data);
          }
        }
      } catch {
        // Server-rendered initial stories stay visible on transient failures.
      } finally {
        setIsLoading(false);
      }
    };

    void fetchTestimonials();
  }, []);

  // Scrolls the carousel left or right.
  const scrollByDirection = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    triggerHaptic();
    const { scrollLeft, clientWidth } = scrollRef.current;
    const scrollAmount = clientWidth * 0.8;
    scrollRef.current.scrollTo({
      left: direction === "left" ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
      behavior: "smooth",
    });
  };

  // Mouse drag handlers for desktop scrolling.
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!scrollRef.current) return;
    setIsMouseDown(true);
    setHasMoved(false);
    startXRef.current = e.pageX - scrollRef.current.offsetLeft;
    scrollLeftRef.current = scrollRef.current.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isMouseDown || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startXRef.current) * 1.4;
    if (Math.abs(walk) > 6) {
      setHasMoved(true);
    }
    scrollRef.current.scrollLeft = scrollLeftRef.current - walk;
  };

  const handleMouseUpOrLeave = () => {
    setIsMouseDown(false);
  };

  // Keyboard arrow key navigation.
  const handleKeyDownTrack = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollByDirection("left");
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollByDirection("right");
    }
  };

  // Show loading placeholder while fetching.
  if (isLoading && stories.length === 0) {
    return (
      <div className="py-16 text-center text-xs uppercase tracking-widest text-[var(--gold)] animate-pulse font-sans">
        {t("home.testimonials.loading", "Retrieving Patron Stories...")}
      </div>
    );
  }

  if (stories.length === 0) return null;

  const displaySubtitle = subtitle || t("home.testimonials.subtitle", "Verified Patron Feedback");
  const displayTitle =
    title ||
    t("home.testimonials.title", "{brand} Stories & Testimonials").replace("{brand}", brandName);

  return (
    <section className="w-full bg-[var(--card-bg)]/40 border-y border-[var(--border)]/40 font-sans select-none overflow-hidden text-left animate-fadein">
      <div className={`max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16 py-16 md:py-20`}>
      {/* Header and slider controls */}
      <div className="flex flex-col sm:flex-row justify-between items-center sm:items-end mb-8 sm:mb-10 gap-4">
        <div className="text-center sm:text-left">
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-2 font-bold flex items-center justify-center sm:justify-start gap-1.5">
            <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
            {displaySubtitle}
          </span>
          <KineticTitle
            text={displayTitle}
            as="h2"
            className="text-2xl sm:text-3xl md:text-4xl font-normal font-serif text-[var(--text)] tracking-wide"
            />
          <div className="luxe-hairline w-12 mt-3 mx-auto sm:mx-0" />
        </div>

        {stories.length > 1 && (
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollByDirection("left")}
              className="w-9 h-9 sm:w-10 sm:h-10 border border-[var(--border)] hover:border-[var(--gold)] hover:text-[var(--gold)] text-[var(--text)] rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-95 bg-[var(--card-bg)] shadow-sm"
              aria-label={t("home.testimonials.ariaPrevious", "Previous story")}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => scrollByDirection("right")}
              className="w-9 h-9 sm:w-10 sm:h-10 border border-[var(--border)] hover:border-[var(--gold)] hover:text-[var(--gold)] text-[var(--text)] rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-95 bg-[var(--card-bg)] shadow-sm"
              aria-label={t("home.testimonials.ariaNext", "Next story")}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Carousel track with mouse drag and keyboard support */}
      <div
        tabIndex={0}
        ref={scrollRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        onKeyDown={handleKeyDownTrack}
        role="region"
        aria-label={t("home.testimonials.ariaTrack", "Testimonials slider track")}
        className={`flex overflow-x-auto scroll-smooth gap-4 sm:gap-6 pb-6 no-scrollbar snap-x snap-mandatory px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/50 rounded-3xl ${
          isMouseDown ? "cursor-grabbing select-none" : "cursor-grab"
        }`}
      >
        {stories.map((item) => (
          <div
            key={item.id}
            className="w-[85vw] max-w-[340px] sm:w-[340px] md:w-[380px] snap-center shrink-0 bg-[var(--card-bg)] border border-[var(--border)] hover:border-[var(--gold)]/50 rounded-3xl p-5 sm:p-7 flex flex-col justify-between shadow-sm transition-all duration-300 relative group overflow-hidden text-left"
          >
            <Quote size={32} className="text-[var(--gold)] opacity-[0.08] absolute top-5 right-5 pointer-events-none" />

            <div>
              {/* Star rating and verified badge */}
              <div className="flex justify-between items-center mb-4 sm:mb-5">
                <div
                  className="flex gap-1 text-[var(--gold)]"
                  role="img"
                  aria-label={t("home.testimonials.ratingAria", "Rated {rating} out of 5").replace("{rating}", String(Math.round(item.rating)))}
                >
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={13} fill={i < Math.round(item.rating) ? "currentColor" : "none"} aria-hidden="true" />
                  ))}
                </div>

                {item.verified && (
                  <span className="inline-flex items-center gap-1 text-[8px] font-bold text-green-600 bg-green-500/10 px-2.5 py-1 rounded-full uppercase tracking-wider border border-green-500/20">
                    <CheckCircle2 size={10} /> {t("home.testimonials.verifiedPatron", "Verified Patron")}
                  </span>
                )}
              </div>

              {/* Testimonial text */}
              <p className="text-xs text-[var(--text)] font-sans font-light leading-relaxed italic mb-5 break-words">
                &ldquo;{item.quote}&rdquo;
              </p>

              {/* Photo and video attachment buttons */}
              {(item.image || item.video) && (
                <div className="flex gap-2.5 mb-5 pt-2 border-t border-[var(--border)]/40">
                  {item.image && (
                    <button
                      type="button"
                      onClick={(e) => {
                        if (hasMoved) {
                          e.preventDefault();
                          return;
                        }
                        triggerHaptic();
                        setActiveMedia({ type: "image", url: item.image! });
                      }}
                      className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--gold)] transition-all cursor-pointer group/img shrink-0 shadow-sm"
                      title={t("home.testimonials.viewFullPhoto", "Click to view full photo")}
                    >
                      {canUseNextImage(item.image) ? (
                        <Image
                          src={item.image}
                          alt={t("home.testimonials.attachmentAlt", "Review attachment")}
                          fill
                          className="object-cover group-hover/img:scale-110 transition-transform"
                          sizes="56px"
                        />
                      ) : (
                        <img
                          src={item.image}
                          alt={t("home.testimonials.attachmentAlt", "Review attachment")}
                          className="absolute inset-0 w-full h-full object-cover group-hover/img:scale-110 transition-transform"
                          loading="lazy"
                          decoding="async"
                        />
                      )}
                      <span className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity text-white">
                        <Camera size={13} />
                      </span>
                    </button>
                  )}

                  {item.video && (
                    <button
                      type="button"
                      onClick={(e) => {
                        if (hasMoved) {
                          e.preventDefault();
                          return;
                        }
                        triggerHaptic();
                        setActiveMedia({ type: "video", url: item.video! });
                      }}
                      className="px-3.5 py-2 bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--gold)] text-[var(--gold)] rounded-xl flex items-center gap-1.5 text-[8.5px] sm:text-[9px] uppercase tracking-wider font-bold transition-all cursor-pointer hover:bg-[var(--gold)]/10 active:scale-95 shadow-sm"
                    >
                      <Video size={13} className="animate-pulse" /> {t("home.testimonials.watchVideoStory", "Watch Video Story")}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Author avatar and title */}
            <div className="border-t border-[var(--border)]/50 pt-4 sm:pt-5 flex items-center gap-3">
              <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-[var(--border)] bg-[var(--bg)] overflow-hidden shrink-0 flex items-center justify-center font-serif text-xs sm:text-sm font-bold text-[var(--gold)] shadow-inner">
                {item.avatar ? (
                  canUseNextImage(item.avatar) ? (
                    <Image src={item.avatar} alt={item.name} fill className="object-cover" sizes="40px" />
                  ) : (
                    <img
                      src={item.avatar}
                      alt={item.name}
                      className="absolute inset-0 w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  )
                ) : (
                  item.name.slice(0, 2).toUpperCase()
                )}
              </div>

              <div className="flex flex-col text-left min-w-0">
                <span className="font-serif text-xs sm:text-sm font-semibold text-[var(--text)] truncate">
                  {item.name}
                </span>
                <span className="text-[8px] sm:text-[9px] uppercase tracking-wider text-[var(--muted)] font-medium truncate">
                  {item.title || t("home.testimonials.verifiedPatron", "Verified Patron")}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Lightbox portal for media previews */}
      {isClient &&
        activeMedia &&
        createPortal(
          <div
            onClick={() => setActiveMedia(null)}
            className="fixed inset-0 bg-black/90 backdrop-blur-md z-[99999] flex items-center justify-center p-4 sm:p-6 animate-fadein font-sans select-none"
          >
            <div
              ref={lightboxRef}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              className="relative w-full max-w-3xl max-h-[85vh] flex items-center justify-center"
            >
              <button
                type="button"
                onClick={() => setActiveMedia(null)}
                className="absolute -top-12 right-0 sm:-top-2 sm:-right-14 text-[var(--gold)] border border-[var(--gold)]/30 w-11 h-11 rounded-full flex items-center justify-center hover:bg-[var(--gold)] hover:text-black transition-colors cursor-pointer z-50 shadow-2xl active:scale-95"
                aria-label={t("home.testimonials.closeLightbox", "Close Lightbox")}
              >
                <X size={20} />
              </button>

              {renderUniversalMedia(activeMedia, t)}
            </div>
          </div>,
          document.body
        )}
      </div>
    </section>
  );
};

export default TestimonialsSection;
