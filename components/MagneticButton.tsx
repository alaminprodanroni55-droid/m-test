// components/MagneticButton.tsx
"use client";

import React, { useState, useRef, useEffect } from "react";

interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
  strength?: number; // Attraction strength multiplier (0.1 to 0.5)
  maxDisplacement?: number; // Maximum movement limit in pixels
}

export function MagneticButton({
  children,
  className = "",
  strength = 0.35,
  maxDisplacement = 12,
}: MagneticButtonProps) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const [isFinePointer, setIsFinePointer] = useState(false);
  const buttonRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Only enable magnetic pull on mouse/pointer devices; disable on mobile touchscreens
    if (typeof window !== "undefined") {
      const finePointer = window.matchMedia("(pointer: fine)").matches;
      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setIsFinePointer(finePointer && !prefersReducedMotion);
    }
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!buttonRef.current || !isFinePointer) return;

    const rect = buttonRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const distanceX = e.clientX - centerX;
    const distanceY = e.clientY - centerY;

    // Clamp displacement to prevent unnatural large jumps
    const pullX = Math.max(-maxDisplacement, Math.min(maxDisplacement, distanceX * strength));
    const pullY = Math.max(-maxDisplacement, Math.min(maxDisplacement, distanceY * strength));

    setPosition({ x: pullX, y: pullY });
  };

  const handleMouseEnter = () => {
    if (!isFinePointer) return;
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setPosition({ x: 0, y: 0 });
  };

  return (
    <div
      ref={buttonRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        transition: isHovered
          ? "transform 0.18s cubic-bezier(0.25, 1, 0.5, 1)"
          : "transform 0.65s cubic-bezier(0.16, 1, 0.3, 1)",
        willChange: "transform",
      }}
      className={`inline-block ${className}`}
    >
      {children}
    </div>
  );
}

export default MagneticButton;
