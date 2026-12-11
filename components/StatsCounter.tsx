// components/StatsCounter.tsx
// Displays animated statistics counters for brand provenance metrics such as
// patron count, delivery reach, secure escrow, and heritage years. Renders
// only admin-configured or live API data (no fabricated defaults) and
// respects reduced motion preferences.

"use client";

import type { FC } from "react";
import { useEffect, useRef, useState } from "react";
import { Users, Globe, ShieldCheck, Clock, Sparkles, Award } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import type { StatLocalizedLabel } from "@/types/admin";

export interface StatItem {
  id: string;
  value: number | string;
  hybrid?: boolean;
  label: string | StatLocalizedLabel;
  suffix?: string;
  prefix?: string;
}

interface StatsCounterProps {
  initialStats?: StatItem[];
  className?: string;
}

// Resolves a counter label to display text for the active language,
// falling back to English and then to any non-empty translation.
function resolveLabel(label: string | StatLocalizedLabel | undefined, language: string): string {
  if (typeof label === "string") return label;
  if (label && typeof label === "object") {
    return (
      label[language] ||
      label.en ||
      Object.values(label).find((v) => typeof v === "string" && v.length > 0) ||
      ""
    );
  }
  return "";
}

// Returns a suitable icon based on the stat label or index.
function getStatIcon(label: string, idx: number) {
  const l = (label || "").toLowerCase();
  if (l.includes("patron") || l.includes("vip") || l.includes("member") || l.includes("user")) {
    return <Users size={16} className="text-[var(--gold)]" />;
  }
  if (l.includes("countr") || l.includes("deliver") || l.includes("global") || l.includes("world")) {
    return <Globe size={16} className="text-[var(--gold)]" />;
  }
  if (l.includes("escrow") || l.includes("secure") || l.includes("trust") || l.includes("guarantee")) {
    return <ShieldCheck size={16} className="text-[var(--gold)]" />;
  }
  if (l.includes("year") || l.includes("heritage") || l.includes("craft") || l.includes("history")) {
    return <Clock size={16} className="text-[var(--gold)]" />;
  }
  return idx === 0 ? <Award size={16} className="text-[var(--gold)]" /> : <Sparkles size={16} className="text-[var(--gold)]" />;
}

export const StatsCounter: FC<StatsCounterProps> = ({
  initialStats,
  className = "",
}) => {
  // Initializes stats from server-provided props only — no fabricated
  // defaults; the live API fetch refreshes aggregated counter values after
  // mount (e.g. the hybrid real-user overlay).
  const [stats, setStats] = useState<StatItem[]>(() =>
    initialStats && initialStats.length > 0 ? initialStats : []
  );

  const [counts, setCounts] = useState<Record<string, number>>({});
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const { t, language } = useTranslation();

  // Detects user preference for reduced motion for accessibility.
  useEffect(() => {
    if (typeof window !== "undefined") {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      setPrefersReducedMotion(mq.matches);

      const motionHandler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
      mq.addEventListener("change", motionHandler);
      return () => mq.removeEventListener("change", motionHandler);
    }
  }, []);

  // Syncs with initial stats from props.
  useEffect(() => {
    if (initialStats && initialStats.length > 0) {
      setStats(initialStats);
    }
  }, [initialStats]);

  // Fetches live statistics from the API.
  useEffect(() => {
    const fetchLiveStats = async () => {
      try {
        // Enforce cache bypassing to always fetch real-time aggregated counter values
        const res = await fetch("/api/stats", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            const validData = data.map((item: Record<string, unknown>) => ({
              ...item,
              value: Number(item.value) >= 0 ? Number(item.value) : 0,
            }));
            setStats(validData as StatItem[]);
          }
        }
      } catch {
        // Server-rendered initial stats remain visible on transient failures.
      }
    };

    void fetchLiveStats();
  }, []);

  // Sets up an IntersectionObserver to trigger animation when the section becomes visible.
  useEffect(() => {
    if (!sectionRef.current) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(sectionRef.current);

    const fallbackTimer = setTimeout(() => {
      setIsVisible(true);
    }, 700);

    return () => {
      observer.disconnect();
      clearTimeout(fallbackTimer);
    };
  }, []);

  // Runs fluid counting animation and synchronizes dynamically on new data arrival
  useEffect(() => {
    if (!isVisible || stats.length === 0) return;

    if (prefersReducedMotion) {
      const immediateCounts: Record<string, number> = {};
      stats.forEach((stat) => {
        immediateCounts[stat.id] = Number(stat.value) || 0;
      });
      setCounts(immediateCounts);
      return;
    }

    const duration = 1400;
    const startTime = Date.now();
    let animationFrameId: number;

    const easeOutQuad = (t: number): number => t * (2 - t);

    const updateCounts = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(1, elapsed / duration);
      const easedProgress = easeOutQuad(progress);

      const nextCounts: Record<string, number> = {};
      stats.forEach((stat) => {
        const target = Number(stat.value) || 0;
        nextCounts[stat.id] = Math.floor(easedProgress * target);
      });

      setCounts(nextCounts);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(updateCounts);
      }
    };

    animationFrameId = requestAnimationFrame(updateCounts);

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [isVisible, stats, prefersReducedMotion]);

  if (stats.length === 0) return null;

  // Count-aware columns: the default 4-counter layout stays balanced, while
  // larger configured sets reflow into 3 columns before the 4-column layout.
  const gridClass =
    stats.length <= 4
      ? "grid-cols-2 md:grid-cols-4"
      : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4";

  return (
    <section
      ref={sectionRef}
      role="region"
      aria-label={t("common.statsAria", "Atelier Provenance & Statistics Overview")}
      className={`py-12 md:py-16 bg-[var(--card-bg)]/30 border-y border-[var(--border)]/40 font-sans select-none animate-fadein ${className}`}
    >
      <div className={`max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16`}>
        <div className={`grid gap-8 md:gap-12 text-center ${gridClass}`}>
          {stats.map((stat, idx) => {
            const targetVal = Number(stat.value) || 0;
            const displayNum =
              counts[stat.id] !== undefined ? counts[stat.id] : targetVal;
            const resolvedLabel = resolveLabel(stat.label, language);

            const fullFormattedText = `${stat.prefix || ""}${targetVal.toLocaleString()}${stat.suffix || ""} ${resolvedLabel}`;

            return (
              <div
                key={stat.id || idx}
                className="flex flex-col items-center group p-3 rounded-2xl transition-all duration-300 hover:bg-[var(--card-bg)]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/50"
              >
                <span className="sr-only">{fullFormattedText}</span>

                <div className="mb-2 p-2 rounded-xl bg-[var(--gold)]/10 border border-[var(--gold)]/25 group-hover:scale-110 group-hover:bg-[var(--gold)]/20 transition-all duration-300">
                  {getStatIcon(resolvedLabel, idx)}
                </div>

                <span
                  aria-hidden="true"
                  className="font-serif text-3xl md:text-4xl lg:text-5xl font-bold text-[var(--gold)] tracking-wide group-hover:scale-105 transition-transform duration-300 tabular-nums"
                >
                  {stat.prefix || ""}
                  {displayNum.toLocaleString()}
                  {stat.suffix || ""}
                </span>

                <span
                  aria-hidden="true"
                  className="text-[10px] md:text-xs uppercase tracking-widest text-[var(--muted)] font-semibold mt-2 group-hover:text-[var(--text)] transition-colors"
                >
                  {resolvedLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default StatsCounter;
