"use client";

import type React from "react";
import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import type { Dispatch, SetStateAction } from "react";

import type {
  Product,
  Variant,
} from "@/types/ecommerce";
import { buildSceneViewerIntent, clearQueryParam, openArQuickLook } from "@/lib/arLaunch";

export function useProductGallery({ product, activeVariant, safeVariants, selectedVariantIndex, setSelectedVariantIndex, productId }: { product: Product | null; activeVariant: Variant; safeVariants: Variant[]; selectedVariantIndex: number; setSelectedVariantIndex: Dispatch<SetStateAction<number>>; productId: string }) {

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [_lightboxIndex, setLightboxIndex] = useState(0);

  const [arModalOpen, setArModalOpen] = useState(false);

  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomStyle, setZoomStyle] = useState<React.CSSProperties>({ transformOrigin: "center" });

  // touchMovedRef distinguishes a tap from a swipe so tapping while zoomed
  // doesn't accidentally open the lightbox.
  const touchMovedRef = useRef(false);

  // Pending zoom-reset so a new gesture (or unmount) can cancel it.
  const zoomResetTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (zoomResetTimerRef.current !== null) {
        window.clearTimeout(zoomResetTimerRef.current);
      }
    };
  }, []);

  const [osType, setOsType] = useState<"ios" | "android" | "desktop">("desktop");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const userAgent = navigator.userAgent || navigator.vendor || (typeof window.opera === "string" ? window.opera : "");
      if (/iPad|iPhone|iPod/.test(userAgent) && !window.MSStream) setOsType("ios");
      else if (/android/i.test(userAgent)) setOsType("android");
      else setOsType("desktop");
    }
  }, []);

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [touchStartXGallery, setTouchStartXGallery] = useState(0);
  const [touchEndXGallery, setTouchEndXGallery] = useState(0);

  // Reset the image index when the variant or product changes.
  useEffect(() => {
    setSelectedImageIndex(0);
  }, [selectedVariantIndex, productId]);

  // Priority: variant's multi-angle gallery → variant cover → product cover.
  const activeVariantImages = useMemo<string[]>(() => {
    if (!product || !activeVariant) return [];
  // 1. Multi-angle gallery configured on this variant.
  if (activeVariant.images && Array.isArray(activeVariant.images) && activeVariant.images.length > 0) {
    return activeVariant.images;
  }

  // 2. Variant cover (also covers offline/demo where extra angles are absent).
  if (activeVariant.image) {
    return [activeVariant.image];
  }

  // 3. Product catalog cover.
  return [product.image];
}, [product, activeVariant]);

  const currentDisplayImage = activeVariantImages[selectedImageIndex] || activeVariant?.image || product?.image || null;

  // Resolves the high-resolution zoom source for the currently displayed
  // angle, if a zoomMap or zoomImage is configured.
  const current4KZoomImage = useMemo<string | null>(() => {
    if (!activeVariant || !currentDisplayImage) return null;

    if (activeVariant.zoomMap && activeVariant.zoomMap[currentDisplayImage]) {
      return activeVariant.zoomMap[currentDisplayImage];
    }

    if (selectedImageIndex === 0 && activeVariant.zoomImage) {
      return activeVariant.zoomImage;
    }

    return null;
  }, [activeVariant, currentDisplayImage, selectedImageIndex]);

  // Preload the 4K source so the first zoom doesn't flash.
  useEffect(() => {
    if (current4KZoomImage && typeof window !== "undefined") {
      const preloadImg = new window.Image();
      preloadImg.src = current4KZoomImage;
    }
  }, [current4KZoomImage]);

  const activeImageToRender = (isZoomed && current4KZoomImage)
    ? current4KZoomImage
    : currentDisplayImage || product?.image || "";

  const isCurrentHighRes = isZoomed && Boolean(current4KZoomImage);

  const handleThumbnailClick = (imgUrl: string, imgIdx: number) => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try { navigator.vibrate(15); } catch (_err) {}
    }
    setSelectedImageIndex(imgIdx);

    // If the clicked thumbnail belongs to a different variant, sync the
    // variant selection so the rest of the panel stays consistent.
    const matchedVarIdx = safeVariants.findIndex(
      (v) => v.image === imgUrl || v.images?.includes(imgUrl)
    );
    if (matchedVarIdx !== -1 && matchedVarIdx !== selectedVariantIndex) {
      setSelectedVariantIndex(matchedVarIdx);
    }
  };

  const handleNextImage = useCallback((e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedImageIndex((prev) => (prev === activeVariantImages.length - 1 ? 0 : prev + 1));
  }, [activeVariantImages.length]);

  const handlePrevImage = useCallback((e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedImageIndex((prev) => (prev === 0 ? activeVariantImages.length - 1 : prev - 1));
  }, [activeVariantImages.length]);

  // Pinch-to-zoom + desktop cursor magnification state.
  const [zoomFactor, setZoomFactor] = useState<number>(2.5);
  const [dynamicZoomBadge, setDynamicZoomBadge] = useState<string>("2.5x");
  const [pinchActive, setPinchActive] = useState<boolean>(false);
  const initialPinchDistRef = useRef<number | null>(null);
  const initialZoomFactorRef = useRef<number>(2.5);

  const getTouchDistance = (t1: React.Touch, t2: React.Touch) => {
    return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
  };

  // Midpoint between two touches, clamped to the image bounds.
  const getTouchMidpoint = (t1: React.Touch, t2: React.Touch, rect: DOMRect) => {
    const midX = (t1.clientX + t2.clientX) / 2 - rect.left;
    const midY = (t1.clientY + t2.clientY) / 2 - rect.top;
    return {
      x: Math.max(0, Math.min(rect.width, midX)),
      y: Math.max(0, Math.min(rect.height, midY)),
    };
  };

  // On desktop, the transform-origin follows the cursor — that's what makes
  // the zoom feel like a magnifying glass.
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomStyle({ transformOrigin: `${x}% ${y}%` });
  };

  const handleGalleryTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchMovedRef.current = false;

    // Two fingers → start pinch. Base the origin on the pinch midpoint.
    if (e.touches.length === 2) {
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      const rect = e.currentTarget.getBoundingClientRect();
      const mid = getTouchMidpoint(e.touches[0], e.touches[1], rect);

      initialPinchDistRef.current = dist;
      initialZoomFactorRef.current = zoomFactor;
      setPinchActive(true);
      setIsZoomed(true);
      setZoomStyle({
        transformOrigin: `${(mid.x / rect.width) * 100}% ${(mid.y / rect.height) * 100}%`,
      });
      return;
    }

    // One finger → either swipe start or pan when already zoomed.
    if (e.touches.length === 1) {
      setTouchStartXGallery(e.targetTouches[0].clientX);
      setTouchEndXGallery(e.targetTouches[0].clientX);

      if (isZoomed) {
        const touch = e.touches[0];
        const rect = e.currentTarget.getBoundingClientRect();
        const x = Math.max(0, Math.min(rect.width, touch.clientX - rect.left));
        const y = Math.max(0, Math.min(rect.height, touch.clientY - rect.top));
        setZoomStyle({
          transformOrigin: `${(x / rect.width) * 100}% ${(y / rect.height) * 100}%`,
        });
      }
    }
  };

  const handleGalleryTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    touchMovedRef.current = true;

    // Pinch zoom in progress — scale relative to the initial distance.
    if (e.touches.length === 2 && initialPinchDistRef.current) {
      const newDist = getTouchDistance(e.touches[0], e.touches[1]);
      const rect = e.currentTarget.getBoundingClientRect();
      const mid = getTouchMidpoint(e.touches[0], e.touches[1], rect);
      const scaleMultiplier = newDist / initialPinchDistRef.current;
      const newFactor = Math.min(3.5, Math.max(1.2, initialZoomFactorRef.current * scaleMultiplier));

      setZoomFactor(newFactor);
      setDynamicZoomBadge(`${newFactor.toFixed(1)}x`);
      setZoomStyle({
        transformOrigin: `${(mid.x / rect.width) * 100}% ${(mid.y / rect.height) * 100}%`,
      });
      return;
    }

    // Single-finger pan while zoomed.
    if (e.touches.length === 1) {
      setTouchEndXGallery(e.targetTouches[0].clientX);

      if (isZoomed) {
        const touch = e.touches[0];
        const rect = e.currentTarget.getBoundingClientRect();
        const x = Math.max(0, Math.min(rect.width, touch.clientX - rect.left));
        const y = Math.max(0, Math.min(rect.height, touch.clientY - rect.top));
        setZoomStyle({
          transformOrigin: `${(x / rect.width) * 100}% ${(y / rect.height) * 100}%`,
        });
      }
    }
  };

  const handleGalleryTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      initialPinchDistRef.current = null;
      setPinchActive(false);
    }

    // Last finger lifted — schedule a zoom reset and, if it wasn't a pan or
    // pinch, treat the gesture as a horizontal swipe to change image.
    if (e.touches.length === 0) {
      if (zoomResetTimerRef.current !== null) {
        window.clearTimeout(zoomResetTimerRef.current);
      }
      zoomResetTimerRef.current = window.setTimeout(() => {
        setIsZoomed(false);
        setZoomFactor(2.5);
        setDynamicZoomBadge("2.5x");
        zoomResetTimerRef.current = null;
      }, 1200);

      const diffX = touchStartXGallery - touchEndXGallery;
      if (Math.abs(diffX) > 45 && !isZoomed && !pinchActive) {
        if (diffX > 0) {
          handleNextImage();
        } else {
          handlePrevImage();
        }
      }
    }
  };

  // A tap opens the lightbox unless the finger moved (which would mean it
  // was a pan / swipe, not a tap).
  const handleImageContainerClick = () => {
    if (touchMovedRef.current) {
      touchMovedRef.current = false;
      return;
    }
    setLightboxIndex(selectedImageIndex);
    setLightboxOpen(true);
  };

  // Native AR: USDZ via rel="ar" anchor (with the poster <img> child Apple
  // requires for Quick Look) on iOS, Scene Viewer intent with a browser
  // fallback on Android, and an in-app fallback modal everywhere else.
  const handleArTrigger = useCallback(() => {
    if (!product) return;
    if (osType === "ios" && product.arUsdzUrl) {
      openArQuickLook(product.arUsdzUrl, activeVariantImages[selectedImageIndex] || product.image);
    } else if (osType === "android" && product.arGltfUrl) {
      window.location.href = buildSceneViewerIntent(
        product.arGltfUrl,
        product.title,
        typeof window !== "undefined" ? window.location.href : undefined
      );
    } else {
      setArModalOpen(true);
    }
  }, [product, osType, activeVariantImages, selectedImageIndex]);

  // QR deep link: landing on the PDP with ?ar=1 jumps straight into the AR
  // experience (native viewer on mobile, orbit modal on desktop), then the
  // param is cleaned so a manual refresh does not re-trigger it.
  const arDeepLinkHandled = useRef(false);
  useEffect(() => {
    if (typeof window === "undefined" || arDeepLinkHandled.current || !product) return;
    const arParam = new URLSearchParams(window.location.search).get("ar");
    if (arParam !== "1") return;
    arDeepLinkHandled.current = true;
    clearQueryParam(window.location.href, "ar");
    const canOpenAr =
      product.arEnabled !== false && (product.arGltfUrl || product.arUsdzUrl);
    if (!canOpenAr) return;
    const timer = window.setTimeout(() => handleArTrigger(), 350);
    return () => window.clearTimeout(timer);
  }, [product, handleArTrigger]);

  return {
    lightboxOpen,
    setLightboxOpen,
    _lightboxIndex,
    setLightboxIndex,
    arModalOpen,
    setArModalOpen,
    isZoomed,
    setIsZoomed,
    zoomStyle,
    setZoomStyle,
    osType,
    setOsType,
    selectedImageIndex,
    setSelectedImageIndex,
    touchStartXGallery,
    setTouchStartXGallery,
    touchEndXGallery,
    setTouchEndXGallery,
    zoomFactor,
    setZoomFactor,
    dynamicZoomBadge,
    setDynamicZoomBadge,
    pinchActive,
    setPinchActive,
    touchMovedRef,
    activeVariantImages,
    currentDisplayImage,
    current4KZoomImage,
    activeImageToRender,
    isCurrentHighRes,
    handleThumbnailClick,
    handleNextImage,
    handlePrevImage,
    initialPinchDistRef,
    initialZoomFactorRef,
    getTouchDistance,
    getTouchMidpoint,
    handleMouseMove,
    handleGalleryTouchStart,
    handleGalleryTouchMove,
    handleGalleryTouchEnd,
    handleImageContainerClick,
    handleArTrigger,
  };
}

export type GalleryModel = ReturnType<typeof useProductGallery>;
