// components/JournalSection.tsx
// This client component renders the editorial journal section on the homepage,
// displaying the three most recent blog posts in a responsive grid layout.
// It includes reading time estimation, formatted dates, and a link to the full
// blog index. The component fetches blog posts from the API and caches them in
// localStorage, with fallback to static data. Each post card features a cover
// image, category badge, title, excerpt, and a call-to-action to read the full
// article.

"use client";

/** Editorial Journal & Blog Showcase */

import type { FC } from "react";
import { useState, useEffect, useMemo, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, ArrowRight, Clock, Sparkles } from "lucide-react";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import { localizeText } from "@/lib/i18n-content";
import { BLOG_POSTS } from "@/lib/data";
import type { StoreSettings } from "@/types/ecommerce";
import { KineticTitle } from "@/components/KineticTitle";

export interface BlogItem {
  id: string;
  image: string;
  category: string;
  title: string;
  excerpt: string;
  date?: string;
  content?: string | null;
}

interface JournalSectionProps {
  initialBlogs?: BlogItem[];
  storeSettings?: StoreSettings | null;
  title?: string;
  subtitle?: string;
}

// Estimates reading time based on word count (average 180 words per minute).
function calculateReadingTime(
  text: string | null | undefined,
  excerpt: string | undefined,
  translate: (path: string, fallback?: string) => string
): string {
  const totalContent = `${excerpt || ""} ${text || ""}`.trim();
  if (!totalContent) return t_minRead(translate, 2);
  const wordCount = totalContent.split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(wordCount / 180));
  return t_minRead(translate, minutes);
}

function t_minRead(translate: (path: string, fallback?: string) => string, count: number): string {
  return translate("home.journal.minRead", "{count} min read").replace("{count}", String(count));
}

// Formats a date string to a readable format (e.g., "Jan 15, 2025").
function formatBlogDate(dateStr?: string): string {
  if (!dateStr) return "";
  const parsed = Date.parse(dateStr);
  if (isNaN(parsed)) return dateStr;
  return new Date(parsed).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export const JournalSection: FC<JournalSectionProps> = ({
  initialBlogs,
  storeSettings: propStoreSettings,
  title,
  subtitle,
}) => {
  const { storeSettings: contextStoreSettings } = useProducts();
  const { t, language } = useTranslation();
  const storeSettings = propStoreSettings || contextStoreSettings;
  const brandName = storeSettings?.storeName || "Maison";

  // State for blog posts, initialized from props, localStorage cache, or static fallback.
  const [blogs, setBlogs] = useState<BlogItem[]>(() => {
    if (initialBlogs && initialBlogs.length > 0) return initialBlogs;
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("maison_cached_blogs");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        } catch (e) {
          console.warn("[JournalSection] Error parsing cached blogs:", e);
        }
      }
    }
    return BLOG_POSTS as BlogItem[];
  });

  const [_isLoading, setIsLoading] = useState<boolean>(() => {
    if (initialBlogs && initialBlogs.length > 0) return false;
    if (typeof window !== "undefined" && localStorage.getItem("maison_cached_blogs")) return false;
    return false;
  });

  // Provides haptic feedback on supported mobile devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  // Sync with server-provided initial data and cache it.
  useEffect(() => {
    if (initialBlogs && initialBlogs.length > 0) {
      setBlogs(initialBlogs);
      if (typeof window !== "undefined") {
        localStorage.setItem("maison_cached_blogs", JSON.stringify(initialBlogs));
      }
      setIsLoading(false);
    }
  }, [initialBlogs]);

  // Background fetch to keep blog data fresh.
  useEffect(() => {
    const fetchLiveBlogs = async () => {
      try {
        const res = await fetch("/api/blog");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setBlogs(data);
            if (typeof window !== "undefined") {
              localStorage.setItem("maison_cached_blogs", JSON.stringify(data));
            }
          }
        }
      } catch (err) {
        console.error("Blogs fetch error:", err);
      } finally {
        setIsLoading(false);
      }
    };

    void fetchLiveBlogs();
  }, []);

  const displaySubtitle =
    subtitle ||
    t("home.journal.subtitle", "{brand} Editorial").replace("{brand}", brandName);
  const displayTitle =
    title ||
    t("home.journal.title", "The {brand} Journal").replace("{brand}", brandName);

  // Display only the three most recent posts.
  const displayList = useMemo(() => {
    return (blogs.length > 0 ? blogs : (BLOG_POSTS as BlogItem[])).slice(0, 3);
  }, [blogs]);

  if (displayList.length === 0) return null;

  return (
    <section className="w-full bg-[var(--card-bg)]/40 border-y border-[var(--border)]/40 select-none font-sans text-left animate-fadein">
      <div className={`max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16 py-16 md:py-20`}>
      {/* Section header */}
      <div className="text-center mb-12">
        <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold flex items-center justify-center gap-1.5">
          <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
          {displaySubtitle}
        </span>
        <KineticTitle
            text={displayTitle}
            as="h2"
            className="text-2xl sm:text-3xl md:text-4xl font-normal font-serif text-[var(--text)] tracking-wide"
            />
        <div className="w-12 h-0.5 bg-[var(--gold)] mt-4 mx-auto" />
      </div>

      {/* 3-column semantic editorial grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        {displayList.map((post) => {
          const readingTime = calculateReadingTime(post.content, post.excerpt, t);
          const formattedDate = formatBlogDate(post.date);

          return (
            <Link
              key={post.id}
              href={`/blog/${post.id}`}
              onClick={triggerHaptic}
              className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden p-5 flex flex-col justify-between hover:border-[var(--gold)]/60 transition-all duration-500 group shadow-sm hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
            >
              <div>
                {/* Cover image with category badge */}
                <div className="relative aspect-[16/10] rounded-2xl overflow-hidden mb-4 bg-[var(--bg)] border border-[var(--border)]/40">
                  <Image
                    src={post.image}
                    alt={localizeText(post, language, "title", post.title)}
                    fill
                    className="object-cover transition-transform duration-1000 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-black/75 backdrop-blur-md text-[var(--gold)] text-[7.5px] uppercase font-bold tracking-widest px-2.5 py-1 rounded-full border border-[var(--gold)]/30 shadow-md">
                    {post.category}
                  </span>
                </div>

                {/* Post metadata and content */}
                <div className="text-left space-y-2">
                  <div className="flex justify-between items-center text-[8px] uppercase tracking-wider font-extrabold text-[var(--muted)] font-mono">
                    <span>{formattedDate || t("home.journal.recentDate", "Recent")}</span>
                    <span className="text-[var(--gold)] flex items-center gap-1">
                      <Clock size={10} /> {readingTime}
                    </span>
                  </div>

                  <h3 className="font-serif text-base font-semibold text-[var(--text)] leading-snug line-clamp-2 group-hover:text-[var(--gold)] transition-colors">
                    {localizeText(post, language, "title", post.title)}
                  </h3>

                  {post.excerpt && (
                    <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed line-clamp-2">
                      {localizeText(post, language, "excerpt", post.excerpt)}
                    </p>
                  )}
                </div>
              </div>

              {/* Call-to-action link */}
              <div className="border-t border-[var(--border)]/40 pt-4 mt-5 text-left flex justify-between items-center">
                <span className="inline-flex items-center gap-1.5 font-sans text-[9px] uppercase tracking-wider font-bold text-[var(--text)]/80 group-hover:text-[var(--gold)] transition-colors">
                  <BookOpen size={11} /> {t("home.journal.readArticle", "Read Full Article")}
                </span>
                <ArrowRight size={12} className="text-[var(--gold)] group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Link to the full journal archive */}
      <div className="mt-12 text-center">
        <Link
          href="/blog"
          onClick={triggerHaptic}
          className="inline-flex items-center justify-center gap-2 px-8 py-3.5 border border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black text-xs uppercase tracking-[0.2em] font-bold rounded-2xl transition-all duration-300 cursor-pointer active:scale-95 shadow-md group"
        >
          <span>{t("home.journal.exploreAll", "Explore All Journal Articles")}</span>
          <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>
      </div>
    </section>
  );
};

export default JournalSection;
