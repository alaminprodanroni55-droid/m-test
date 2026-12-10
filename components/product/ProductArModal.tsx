// components/product/ProductArModal.tsx
// This component renders a modal for viewing products in 3D and Augmented Reality (AR).
// It uses Google's <model-viewer> WebGL component (bundled locally via the shared
// useModelViewer hook — no CDN dependency) to display an interactive 3D model
// with orbit controls on desktop, and provides a QR code (deep-linked with ?ar=1)
// for mobile users to scan and land directly in the AR view. The modal also offers
// direct download links for the 3D asset files (.glb for Android, .usdz for iOS).

"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X, Sparkles, Download, QrCode, RotateCw, AlertTriangle, RotateCcw, Box, WifiOff } from "lucide-react";
import type { Product } from "@/types/ecommerce";
import { useTranslation } from "@/context/LanguageContext";
import { withQueryParam } from "@/lib/arLaunch";
import { useModelViewer } from "@/hooks/useModelViewer";
import SmartImage from "@/components/ui/SmartImage";

// Extended type definitions for Google model-viewer custom element
declare global {
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement> & {
        src?: string;
        alt?: string;
        ar?: boolean;
        "ios-src"?: string;
        "auto-rotate"?: boolean;
        "camera-controls"?: boolean;
        "shadow-intensity"?: string;
        exposure?: string;
        [key: string]: unknown;
      }, HTMLElement>;
    }
  }
}

interface ProductArModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  storeName: string;
}

type ModelState = "loading" | "ready" | "error";

export function ProductArModal({ isOpen, onClose, product, storeName }: ProductArModalProps) {
  const [isClient, setIsClient] = useState(false);
  const [modelState, setModelState] = useState<ModelState>("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const { isReady: mvReady, error: mvError, retry: retryMv } = useModelViewer(isOpen);
  const viewerRef = useRef<HTMLElement | null>(null);
  const { t } = useTranslation();

  // Ensure the component only renders on the client to avoid hydration mismatches.
  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setModelState("loading");
      setReloadKey((key) => key + 1);
    }
  }, [isOpen, product.arGltfUrl]);

  useEffect(() => {
    if (!isOpen) return;

    // Close the modal when the Escape key is pressed.
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose]);

  // Track load / error of the 3D asset so failures surface as a resolvable
  // error UI instead of an eternal "Rendering..." poster.
  const viewerMounted = modelState === "loading";
  useEffect(() => {
    if (!isOpen || !isClient || !mvReady) return;
    const viewer = viewerRef.current;
    if (!viewer) return;

    const handleLoad = () => setModelState("ready");
    const handleError = () => setModelState("error");

    viewer.addEventListener("load", handleLoad);
    viewer.addEventListener("error", handleError);
    return () => {
      viewer.removeEventListener("load", handleLoad);
      viewer.removeEventListener("error", handleError);
    };
  }, [isOpen, isClient, reloadKey, viewerMounted, mvReady]);

  if (!isOpen || !isClient) return null;

  const currentUrl = typeof window !== "undefined" ? window.location.href : "";
  // QR hand-off lands on this product page with ?ar=1, which auto-launches
  // native AR (Quick Look / Scene Viewer) on the scanned phone.
  const arDeepLinkUrl = withQueryParam(currentUrl, "ar", "1");

  const gltfUrl = product.arGltfUrl || null;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/90 backdrop-blur-md z-[99999] flex items-center justify-center p-4 sm:p-6 animate-fadein font-sans select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--card-bg)] border border-[var(--gold)]/40 rounded-3xl p-6 md:p-8 w-full max-w-3xl shadow-2xl relative text-left space-y-6"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-white/70 hover:text-white bg-black/60 border border-white/20 w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors z-30"
          aria-label={t("pdpMod.ar.closeAria", "Close AR Modal")}
        >
          <X size={18} />
        </button>

        {/* Header with brand label */}
        <div className="flex items-center gap-2 text-[var(--gold)] font-bold text-[9px] uppercase tracking-[0.3em]">
          <Sparkles size={14} className="animate-pulse" />
          <span>{t("pdpMod.ar.header", "{storeName} Web-AR Studio").replace("{storeName}", storeName)}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Left column: interactive 3D WebGL orbit viewer */}
          <div className="md:col-span-7 relative aspect-square w-full rounded-2xl border border-[var(--border)] bg-gradient-to-b from-stone-900 to-black overflow-hidden flex items-center justify-center shadow-inner">
            <div className="absolute top-3 left-3 z-20 bg-black/70 backdrop-blur-md border border-[var(--gold)]/40 px-3 py-1 rounded-full text-[8.5px] text-[var(--gold)] font-mono font-bold flex items-center gap-1.5 shadow-md">
              <Box size={12} className="animate-pulse text-[var(--gold)]" />
              <span>{t("pdpMod.ar.orbitTag", "Interactive 3D WebGL Orbit")}</span>
            </div>

            {gltfUrl ? (
              mvError ? (
                /* The bundled model-viewer library itself failed to load. */
                <div className="absolute inset-0 bg-stone-950 flex flex-col items-center justify-center gap-3 p-6 text-center">
                  <WifiOff size={28} className="text-[var(--gold)]" />
                  <p className="text-white/80 text-xs font-mono leading-relaxed">
                    {t("pdpMod.ar.viewerError", "The 3D viewer could not be loaded. Check your connection and try again.")}
                  </p>
                  <button
                    type="button"
                    onClick={() => { setModelState("loading"); setReloadKey((key) => key + 1); retryMv(); }}
                    className="mt-1 px-4 py-2 bg-[var(--gold)]/20 hover:bg-[var(--gold)]/35 border border-[var(--gold)]/50 rounded-full text-[9px] font-bold uppercase tracking-widest text-[var(--gold)] flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw size={12} />
                    {t("pdpMod.ar.modelErrorRetry", "Retry")}
                  </button>
                </div>
              ) : !mvReady ? (
                /* Library chunk still loading — brief branded spinner. */
                <div className="absolute inset-0 bg-stone-950 flex flex-col items-center justify-center gap-2 text-[var(--gold)] text-[9px] uppercase tracking-widest gap-2 font-mono animate-pulse">
                  <RotateCw size={20} className="animate-spin" />
                  <span>{t("pdpMod.ar.viewerLoading", "Starting 3D Engine...")}</span>
                </div>
              ) : modelState !== "error" ? (
                <model-viewer
                  key={reloadKey}
                  ref={viewerRef}
                  src={gltfUrl}
                  {...(product.arUsdzUrl ? { "ios-src": product.arUsdzUrl } : {})}
                  alt={t("pdpMod.ar.modelAlt", "3D model of {title}").replace("{title}", product.title)}
                  ar
                  auto-rotate
                  camera-controls
                  shadow-intensity="1.5"
                  exposure="1.0"
                  style={{ width: "100%", height: "100%", backgroundColor: "transparent" }}
                >
                  <div slot="poster" className="absolute inset-0 bg-stone-950 flex flex-col items-center justify-center text-[var(--gold)] text-[9px] uppercase tracking-widest gap-2 font-mono">
                    <RotateCw size={20} className="animate-spin" />
                    <span>{t("pdpMod.ar.meshLoading", "Rendering 3D WebGL Mesh...")}</span>
                  </div>
                </model-viewer>
              ) : (
                <div className="absolute inset-0 bg-stone-950 flex flex-col items-center justify-center gap-3 p-6 text-center">
                  <AlertTriangle size={28} className="text-red-400" />
                  <p className="text-white/80 text-xs font-mono leading-relaxed">
                    {t("pdpMod.ar.modelError", "The 3D model could not be loaded. The file may be unavailable or corrupted.")}
                  </p>
                  <button
                    type="button"
                    onClick={() => { setModelState("loading"); setReloadKey((key) => key + 1); }}
                    className="mt-1 px-4 py-2 bg-[var(--gold)]/20 hover:bg-[var(--gold)]/35 border border-[var(--gold)]/50 rounded-full text-[9px] font-bold uppercase tracking-widest text-[var(--gold)] flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw size={12} />
                    {t("pdpMod.ar.modelErrorRetry", "Retry")}
                  </button>
                </div>
              )
            ) : (
              /* Honest empty state: no GLB uploaded, so there is nothing to
                 render here — hand the user off to the mobile AR flow. */
              <div className="absolute inset-0 bg-stone-950 flex flex-col items-center justify-center gap-3 p-6 text-center">
                <Sparkles size={26} className="text-[var(--gold)]" />
                <p className="text-white/80 text-xs font-mono leading-relaxed">
                  {t("pdpMod.ar.no3dTitle", "3D web preview is not available for this piece.")}
                </p>
                <p className="text-white/50 text-[10px] font-mono leading-relaxed">
                  {t("pdpMod.ar.no3dHint", "Scan the QR code with your phone to place it in your room with Augmented Reality.")}
                </p>
              </div>
            )}

            {/* Hint for desktop users */}
            {gltfUrl && mvReady && modelState !== "error" && (
              <div className="absolute bottom-3 left-3 right-3 z-20 text-[8px] uppercase tracking-widest text-white/60 font-mono bg-black/60 backdrop-blur-md p-2 rounded-xl text-center border border-white/10 pointer-events-none">
                {t("pdpMod.ar.dragHint", "Drag with mouse to orbit 3D model on desktop")}
              </div>
            )}
          </div>

          {/* Right column: QR code for mobile AR and 3D download links */}
          <div className="md:col-span-5 flex flex-col justify-between space-y-4 text-left font-sans">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[var(--text)] leading-tight">
                {product.title}
              </h3>
              <p className="text-xs text-[var(--muted)] font-light leading-relaxed mt-2">
                {t(
                  "pdpMod.ar.arDesc",
                  "Experience Augmented Reality. Scan the QR code below using your iPhone or Android camera to place this 3D masterpiece directly in your room."
                )}
              </p>
            </div>

            {/* QR code card for mobile AR */}
            <div className="p-4 bg-[var(--bg)] border border-[var(--gold)]/30 rounded-2xl flex flex-col items-center text-center space-y-3 shadow-md">
              <div className="p-2 bg-white rounded-xl border border-[var(--border)] shadow-md">
                <SmartImage
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(arDeepLinkUrl)}`}
                  alt={t("pdpMod.ar.qrAlt", "AR Mobile Scan QR")}
                  width={112}
                  height={112}
                  className="w-24 h-24 sm:w-28 sm:h-28 object-contain"
                />
              </div>

              <div className="flex items-center gap-1.5 text-[8.5px] font-bold text-[var(--gold)] uppercase tracking-wider">
                <QrCode size={12} />
                <span>{t("pdpMod.ar.scanWith", "Scan with Mobile Camera")}</span>
              </div>
            </div>

            {/* Direct 3D asset download links */}
            <div className="space-y-2 pt-2 border-t border-[var(--border)]/40">
              <span className="text-[8px] uppercase font-bold text-[var(--muted)] block tracking-wider">
                {t("pdpMod.ar.downloadsTitle", "Direct 3D Asset Downloads:")}
              </span>
              <div className="flex gap-2 text-[8px] font-bold uppercase tracking-wider">
                {product.arGltfUrl && (
                  <a
                    href={product.arGltfUrl}
                    download
                    className="flex-1 py-2 px-2.5 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--text)] hover:text-black border border-[var(--border)] rounded-xl transition-all flex items-center justify-center gap-1"
                  >
                    <Download size={10} /> {t("pdpMod.ar.androidGlb", "Android (.glb)")}
                  </a>
                )}
                {product.arUsdzUrl && (
                  <a
                    href={product.arUsdzUrl}
                    download
                    className="flex-1 py-2 px-2.5 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--text)] hover:text-black border border-[var(--border)] rounded-xl transition-all flex items-center justify-center gap-1"
                  >
                    <Download size={10} /> {t("pdpMod.ar.iosUsdz", "iOS (.usdz)")}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
