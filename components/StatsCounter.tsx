// components/StatsCounter.tsx
// Displays animated statistics counters for brand provenance metrics such as
// patron count, delivery reach, secure escrow, and heritage years. Supports
// live API updates, localStorage caching, and reduced motion preferences.

"use client";

import type { FC } from "react";
import { useEffect, useRef, useState, useCallback } from "react";
import { Users, Globe, ShieldCheck, Clock, Sparkles, Award } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";

import { useStableCallback } from "@/hooks/useStableCallback";
export interface StatItem {
  id: string;
  value: number | string;
  label: string;
  suffix?: string;
  prefix?: string;
}

interface StatsCounterProps {
  initialStats?: StatItem[];
  className?: string;
}

const DEFAULT_STATS: StatItem[] = [
  { id: "stat-1", value: 50000, label: "VIP Patrons", prefix: "", suffix: "+" },
  { id: "stat-2", value: 120, label: "Countries Delivered", prefix: "", suffix: "+" },
  { id: "stat-3", value: 100, label: "Secure Escrow", prefix: "$", suffix: "M+" },
  { id: "stat-4", value: 30, label: "Years of Heritage", prefix: "", suffix: "+" },
];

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
  // Initializes stats from props or safe defaults; cached values load after
  // mount so server and client render from the same initial state.
  const [stats, setStats] = useState<StatItem[]>(() => {
    if (initialStats && initialStats.length > 0) return initialStats;
    return DEFAULT_STATS;
  });

  const [counts, setCounts] = useState<Record<string, number>>({});
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);
  const _hasAnimatedRef = useRef<boolean>(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const { t } = useTranslation();

  // Triggers a subtle haptic feedback on supported devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(20);
      } catch {}
    }
  }, []);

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

  // Applies the most recent cached stats after mount without causing a
  // hydration mismatch on the initial paint.
  const applyCachedStats = useStableCallback(() => {
    if (initialStats && initialStats.length > 0) return;
    try {
      const cached = localStorage.getItem("maison_cached_stats");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) setStats(parsed);
      }
    } catch (e) {
      console.warn("[StatsCounter] Error parsing cached counter metrics:", e);
    }
  });

  useEffect(() => {
    applyCachedStats();
  }, [applyCachedStats]);

  // Syncs with initial stats from props and updates localStorage cache.
  useEffect(() => {
    if (initialStats && initialStats.length > 0) {
      setStats(initialStats);
      if (typeof window !== "undefined") {
        localStorage.setItem("maison_cached_stats", JSON.stringify(initialStats));
      }
    }
  }, [initialStats]);

  // Fetches live statistics from the API and updates cache.
  useEffect(() => {
    const fetchLiveStats = async () => {
      try {
        // Enforce cache bypassing to always fetch real-time aggregated counter values
        const res = await fetch("/api/stats", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            const validData = data.map((item: Record<string, unknown>, idx: number) => ({
              ...item,
              value: Number(item.value) >= 0 ? Number(item.value) : DEFAULT_STATS[idx]?.value || 0,
            }));
            setStats(validData as StatItem[]);
            if (typeof window !== "undefined") {
              localStorage.setItem("maison_cached_stats", JSON.stringify(validData));
            }
          }
        }
      } catch (err) {
        console.error("Stats fetch error:", err);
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
      } else {
        triggerHaptic();
      }
    };

    animationFrameId = requestAnimationFrame(updateCounts);

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [isVisible, stats, prefersReducedMotion, triggerHaptic]);

  return (
    <section
      ref={sectionRef}
      role="region"
      aria-label={t("common.statsAria", "Atelier Provenance & Statistics Overview")}
      className={`py-12 md:py-16 bg-[var(--card-bg)]/30 border-y border-[var(--border)]/40 font-sans select-none animate-fadein ${className}`}
    >
      <div className={`max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16`}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12 text-center">
          {stats.map((stat, idx) => {
            const targetVal = Number(stat.value) || 0;
            const displayNum =
              counts[stat.id] !== undefined ? counts[stat.id] : targetVal;

            const fullFormattedText = `${stat.prefix || ""}${targetVal.toLocaleString()}${stat.suffix || ""} ${stat.label}`;

            return (
              <div
                key={stat.id || idx}
                tabIndex={0}
                className="flex flex-col items-center group p-3 rounded-2xl transition-all duration-300 hover:bg-[var(--card-bg)]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/50"
              >
                <span className="sr-only">{fullFormattedText}</span>

                <div className="mb-2 p-2 rounded-xl bg-[var(--gold)]/10 border border-[var(--gold)]/25 group-hover:scale-110 group-hover:bg-[var(--gold)]/20 transition-all duration-300">
                  {getStatIcon(stat.label, idx)}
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
                  {stat.label}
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
