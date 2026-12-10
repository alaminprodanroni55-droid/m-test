// components/Product360Viewer.tsx
// This client component renders an interactive 360-degree product viewer with
// inertial physics, auto-spin, drag-to-rotate, keyboard navigation, and zoom
// capabilities. It supports custom frame URLs or falls back to mock frames
// based on product ID. The viewer is rendered as a modal using React Portal
// and includes a frame indicator for navigation.

"use client";

/** Interactive 360-Degree Studio Viewer */

import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { X, MoveHorizontal, RotateCw, Play, Pause, ZoomIn, ZoomOut, Compass, Sparkles } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";

interface Product360ViewerProps {
  productId: number;
  isOpen: boolean;
  onClose: () => void;
  productTitle: string;
  customFrames?: string[];
  storeName?: string;
}

// Fallback frame sets used when no custom frames are provided.
const MOCK_360_FRAMES: Record<number, string[]> = {
  1: [
    "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800",
    "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800",
    "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800",
    "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800",
    "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800",
    "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800",
    "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800",
    "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800",
  ],
  2: [
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800",
    "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800",
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800",
    "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800",
  ]
};

export function Product360Viewer({
  productId,
  isOpen,
  onClose,
  productTitle,
  customFrames,
  storeName = "Atelier"
}: Product360ViewerProps) {
  const { t } = useTranslation();
  const [isClient, setIsClient] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isAutoSpin, setIsAutoSpin] = useState(true);
  const [imagesLoaded, setImagesLoaded] = useState(false);
  const [isZoomedIn, setIsZoomedIn] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);
  const velocityRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);

  // Provides haptic feedback on supported mobile devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try { navigator.vibrate(15); } catch (_e) {}
    }
  }, []);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Resolves the frame list: custom frames take priority, then mock frames by product ID,
  // otherwise generates a default set.
  const frames = useCallback(() => {
    if (customFrames && customFrames.length >= 3) return customFrames;
    if (MOCK_360_FRAMES[productId]) return MOCK_360_FRAMES[productId];
    
    const base = customFrames?.[0] || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800";
    return Array.from({ length: 12 }).map(() => base);
  }, [customFrames, productId])();

  const totalFrames = frames.length;
  const currentAngle = Math.round((currentFrame / totalFrames) * 360);

  // Preload images to avoid flickering during rotation.
  useEffect(() => {
    if (!isOpen) return;
    setImagesLoaded(false);
    let loadedCount = 0;

    frames.forEach((src) => {
      const img = new Image();
      img.src = src;
      img.onload = () => {
        loadedCount++;
        if (loadedCount >= frames.length) setImagesLoaded(true);
      };
      img.onerror = () => {
        loadedCount++;
        if (loadedCount >= frames.length) setImagesLoaded(true);
      };
    });
  }, [isOpen, frames]);

  // Stops the inertia animation loop.
  const stopInertiaAnimation = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  }, []);

  // Applies inertia deceleration after a drag gesture ends.
  const applyInertia = useCallback(() => {
    if (Math.abs(velocityRef.current) < 0.05) {
      velocityRef.current = 0;
      return;
    }

    const step = velocityRef.current;
    setCurrentFrame((prev) => {
      const next = Math.sign(step) > 0 ? (prev === 0 ? totalFrames - 1 : prev - 1) : (prev === totalFrames - 1 ? 0 : prev + 1);
      return next;
    });

    velocityRef.current *= 0.90; // Smooth deceleration factor.
    animFrameRef.current = requestAnimationFrame(applyInertia);
  }, [totalFrames]);

  // Keyboard and cleanup event listeners.
  useEffect(() => {
    if (!isOpen) return;
    
    setTimeout(() => {
      containerRef.current?.focus({ preventScroll: true });
    }, 100);

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        stopInertiaAnimation();
        onClose();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
      stopInertiaAnimation();
    };
  }, [isOpen, onClose, stopInertiaAnimation]);

  // Auto-spin loop when enabled and not dragging.
  useEffect(() => {
    if (!isOpen || !isAutoSpin || isDragging) return;

    const interval = setInterval(() => {
      setCurrentFrame((prev) => (prev === totalFrames - 1 ? 0 : prev + 1));
    }, 200);

    return () => clearInterval(interval);
  }, [isOpen, isAutoSpin, isDragging, totalFrames]);

  // Pointer event handlers for drag-to-rotate with inertia.
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    stopInertiaAnimation();
    setIsDragging(true);
    setIsAutoSpin(false);
    lastXRef.current = e.clientX;
    lastTimeRef.current = performance.now();
    velocityRef.current = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const now = performance.now();
    const dt = now - lastTimeRef.current;
    const dx = e.clientX - lastXRef.current;

    if (dt > 0) {
      velocityRef.current = dx / dt;
    }

    if (Math.abs(dx) > 10) {
      if (dx > 0) {
        setCurrentFrame((prev) => (prev === 0 ? totalFrames - 1 : prev - 1));
      } else {
        setCurrentFrame((prev) => (prev === totalFrames - 1 ? 0 : prev + 1));
      }
      lastXRef.current = e.clientX;
      lastTimeRef.current = now;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch (err) {
      console.warn("[Product360Viewer] Pointer release captured safely:", err);
    }

    if (Math.abs(velocityRef.current) > 0.15) {
      velocityRef.current = velocityRef.current * 10;
      applyInertia();
    }
  };

  // Keyboard arrow navigation.
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    stopInertiaAnimation();
    if (e.key === "ArrowRight") {
      setIsAutoSpin(false);
      setCurrentFrame((prev) => (prev === totalFrames - 1 ? 0 : prev + 1));
      e.preventDefault();
    } else if (e.key === "ArrowLeft") {
      setIsAutoSpin(false);
      setCurrentFrame((prev) => (prev === 0 ? totalFrames - 1 : prev - 1));
      e.preventDefault();
    }
  };

  if (!isOpen || !isClient) return null;

  return createPortal(
    <div
      onClick={() => { stopInertiaAnimation(); onClose(); }}
      className="fixed inset-0 bg-black/95 z-[99999] flex flex-col items-center justify-center p-4 backdrop-blur-md select-none animate-fadein font-sans"
    >
      {/* Close button */}
      <button
        type="button"
        onClick={() => { stopInertiaAnimation(); onClose(); }}
        className="absolute top-6 right-6 text-[var(--gold)] border border-[var(--gold)]/30 w-11 h-11 rounded-full flex items-center justify-center hover:bg-[var(--gold)] hover:text-black transition-colors cursor-pointer z-50 focus:outline-none"
        aria-label={t("viewer.closeAria", "Close 3D Viewer")}
      >
        <X size={20} />
      </button>

      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl flex flex-col items-center text-center gap-5"
      >
        {/* Header information */}
        <div className="flex flex-col gap-1 items-center">
          <span className="text-[9px] uppercase tracking-[0.4em] text-[var(--gold)] font-bold flex items-center gap-1.5">
            <Sparkles size={12} className="text-[var(--gold)] animate-pulse" />
            {storeName} 360° Studio · Inertial Physics
          </span>
          <h3 className="font-serif text-lg md:text-xl font-normal text-white">{productTitle}</h3>
        </div>

        {/* Interactive 360° viewport */}
        <div
          ref={containerRef}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="slider"
          aria-label="3D 360 degree product rotation preview"
          aria-valuenow={currentFrame}
          aria-valuemin={0}
          aria-valuemax={totalFrames - 1}
          aria-valuetext={`Angle ${currentAngle} degrees`}
          className={`relative aspect-square w-full rounded-3xl border border-white/10 bg-gradient-to-b from-stone-900 to-black overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing shadow-2xl transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[var(--gold)] ${
            isDragging ? "border-[var(--gold)]/60 scale-[0.99]" : ""
          }`}
        >
          {/* Loading state overlay */}
          {!imagesLoaded && (
            <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center gap-2 z-20 text-[var(--gold)] font-sans text-xs uppercase tracking-widest animate-pulse">
              <RotateCw size={22} className="animate-spin" />
              <span>Preloading 360° High-Res Frames...</span>
            </div>
          )}

          {/* Native img by design: rapid frame swaps with arbitrary hosts and
              unknown intrinsic sizes — see CLAUDE.md storefront-image policy */}
          <img loading="lazy" decoding="async"
            src={frames[currentFrame]}
            alt={`360 degree frame rendering angle ${currentAngle} deg`}
            className={`max-w-[85%] max-h-[85%] object-contain pointer-events-none transition-transform duration-300 ${
              isZoomedIn ? "scale-150 cursor-zoom-out" : "scale-100"
            }`}
            draggable="false"
          />

          {/* Angle compass overlay */}
          <div className="absolute top-4 left-4 z-20 bg-black/70 backdrop-blur-md border border-[var(--gold)]/40 px-3 py-1 rounded-full text-[9px] text-[var(--gold)] font-mono font-bold flex items-center gap-1.5 shadow-lg">
            <Compass size={12} className="animate-spin [animation-duration:10s]" />
            <span>{currentAngle}° {t("viewer.angleSuffix", "Angle")}</span>
          </div>

          {/* Control bar */}
          <div className="absolute bottom-4 inset-x-4 flex items-center justify-between pointer-events-none">
            <div className="flex items-center gap-2 text-white/70 text-[9px] uppercase tracking-widest font-semibold bg-black/70 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/15 shadow-md">
              <MoveHorizontal size={13} className="text-[var(--gold)]" />
              <span>{t("viewer.swipeHint", "Swipe to spin with momentum")}</span>
            </div>

            <div className="flex items-center gap-2 pointer-events-auto">
              {/* Zoom toggle */}
              <button
                type="button"
                onClick={() => { triggerHaptic(); setIsZoomedIn(!isZoomedIn); }}
                className="bg-black/70 hover:bg-[var(--gold)] text-white hover:text-black backdrop-blur-md border border-white/20 p-2 rounded-full cursor-pointer transition-all active:scale-95 shadow-md"
                title={isZoomedIn ? t("viewer.zoomOut", "Zoom Out") : t("viewer.zoomIn", "Zoom In")}
              >
                {isZoomedIn ? <ZoomOut size={13} /> : <ZoomIn size={13} />}
              </button>

              {/* Auto-spin toggle */}
              <button
                type="button"
                onClick={() => { triggerHaptic(); setIsAutoSpin(!isAutoSpin); stopInertiaAnimation(); }}
                className="bg-black/70 hover:bg-[var(--gold)] text-white hover:text-black backdrop-blur-md border border-white/20 px-3 py-1.5 rounded-full flex items-center gap-1.5 cursor-pointer text-[8px] uppercase tracking-widest font-bold transition-all active:scale-95 shadow-md"
              >
                {isAutoSpin ? <Pause size={10} /> : <Play size={10} />}
                <span>{isAutoSpin ? "Pause" : "Auto-Spin"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Frame navigation dots */}
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {frames.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => { stopInertiaAnimation(); setIsAutoSpin(false); setCurrentFrame(i); triggerHaptic(); }}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                i === currentFrame ? "bg-[var(--gold)] w-6 shadow-[0_0_8px_rgba(197,168,128,0.6)]" : "bg-white/20 w-1.5 hover:bg-white/40"
              }`}
              aria-label={`Jump to frame ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
