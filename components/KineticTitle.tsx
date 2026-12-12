// components/KineticTitle.tsx
"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";

interface KineticTitleProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "h4" | "span" | "div";
  className?: string;
  delay?: number;
  stagger?: number;
  threshold?: number;
}

export function KineticTitle({
  text,
  as: Component = "h2",
  className = "",
  delay = 0.05,
  stagger = 0.045,
  threshold = 0.15,
}: KineticTitleProps) {
  const [isRevealed, setIsRevealed] = useState(false);
  const titleRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const node = titleRef.current;
    if (!node) return;

    // Respect user accessibility preference for reduced motion
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      setIsRevealed(true);
      return;
    }

    // Trigger word animation when heading enters the viewport
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsRevealed(true);
          observer.disconnect();
        }
      },
      { threshold }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [threshold]);

  // Split plain text into distinct word tokens while preserving spacing
  const words = useMemo(() => {
    if (!text) return [];
    return text.trim().split(/\s+/);
  }, [text]);

  return (
    <Component
      ref={titleRef as unknown as React.LegacyRef<HTMLDivElement>}
      aria-label={text}
      className={`inline-block ${className}`}
    >
      {/* Accessible visual split spans masked for screen readers */}
      <span aria-hidden="true" className="inline">
        {words.map((word, idx) => (
          <span
            key={idx}
            className="inline-block overflow-hidden align-top mr-[0.28em] last:mr-0 pb-[0.08em]"
          >
            <span
              style={{
                transform: isRevealed
                  ? "translate3d(0, 0%, 0)"
                  : "translate3d(0, 115%, 0)",
                opacity: isRevealed ? 1 : 0.05,
                transition: `transform 1.15s var(--ease-luxe, cubic-bezier(0.16, 1, 0.3, 1)) ${
                  delay + idx * stagger
                }s, opacity 0.9s var(--ease-luxe, cubic-bezier(0.16, 1, 0.3, 1)) ${
                  delay + idx * stagger
                }s`,
                willChange: "transform, opacity",
              }}
              className="inline-block"
            >
              {word}
            </span>
          </span>
        ))}
      </span>
    </Component>
  );
}

export default KineticTitle;
