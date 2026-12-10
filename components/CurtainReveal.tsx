// components/CurtainReveal.tsx
"use client";

import React, { useState, useEffect, useRef } from "react";

interface CurtainRevealProps {
  children: React.ReactNode;
  className?: string;
  direction?: "up" | "down" | "left" | "right";
  delay?: number;
}

export function CurtainReveal({
  children,
  className = "",
  direction = "up",
  delay = 0,
}: CurtainRevealProps) {
  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    // Accessibility check: instantly reveal if user prefers reduced motion
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      setIsVisible(true);
      return;
    }

    // Hardware-accelerated viewport observer
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, []);

  // Compute dynamic clip-path based on directional prop
  const getClipPath = () => {
    if (isVisible) {
      return "inset(0% 0% 0% 0%)";
    }
    switch (direction) {
      case "down":
        return "inset(0% 0% 100% 0%)";
      case "left":
        return "inset(0% 100% 0% 0%)";
      case "right":
        return "inset(0% 0% 0% 100%)";
      case "up":
      default:
        return "inset(100% 0% 0% 0%)";
    }
  };

  // Trailing gold glow positioning and direction
  const getGlowStyles = () => {
    switch (direction) {
      case "left":
        return {
          gradient: "bg-gradient-to-r from-[var(--gold)]/20 via-transparent to-transparent",
          transform: isVisible ? "translateX(-100%)" : "translateX(0%)",
        };
      case "right":
        return {
          gradient: "bg-gradient-to-l from-[var(--gold)]/20 via-transparent to-transparent",
          transform: isVisible ? "translateX(100%)" : "translateX(0%)",
        };
      case "down":
        return {
          gradient: "bg-gradient-to-b from-[var(--gold)]/20 via-transparent to-transparent",
          transform: isVisible ? "translateY(100%)" : "translateY(0%)",
        };
      case "up":
      default:
        return {
          gradient: "bg-gradient-to-t from-[var(--gold)]/20 via-transparent to-transparent",
          transform: isVisible ? "translateY(-100%)" : "translateY(0%)",
        };
    }
  };

  const glowConfig = getGlowStyles();

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${className}`}
    >
      {/* Primary masked layer with scale zoom-out */}
      <div
        style={{
          clipPath: getClipPath(),
          WebkitClipPath: getClipPath(),
          transition: `clip-path 1.25s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s, -webkit-clip-path 1.25s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s, transform 1.4s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s`,
          transform: isVisible ? "scale(1)" : "scale(1.12)",
          willChange: "clip-path, transform",
        }}
        className="w-full h-full relative"
      >
        {children}
      </div>

      {/* Trailing luxury shimmer bar */}
      <div
        style={{
          transform: glowConfig.transform,
          transition: `transform 1.25s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s`,
          willChange: "transform",
        }}
        className={`absolute inset-0 pointer-events-none z-10 ${glowConfig.gradient} opacity-50`}
      />
    </div>
  );
}

export default CurtainReveal;
