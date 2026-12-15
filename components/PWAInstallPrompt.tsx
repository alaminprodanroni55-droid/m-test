// components/PWAInstallPrompt.tsx
// This client component manages the Progressive Web App (PWA) installation prompt
// and guide modal. It detects if the app is already installed, checks if the
// user has previously dismissed the prompt (with a 30-minute cooldown), and
// provides platform-specific installation instructions for iOS and Android.
// The component supports dynamic branding and icons from store settings.

"use client";

import { useState, useEffect } from "react";
import { Download, X, Smartphone, Sparkles, Share2, ShieldCheck } from "lucide-react";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import SmartImage from "@/components/ui/SmartImage";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export function PWAInstallPrompt() {
  const { storeSettings } = useProducts();
  const { t } = useTranslation();
  
  const brandName = storeSettings?.storeName || "MAISON";
  const pwaIcon = storeSettings?.pwaIconUrl || storeSettings?.storeLogoUrl || null;

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  // Detect if the app is already running in standalone (installed) mode,
  // and set up the beforeinstallprompt event listener.
  useEffect(() => {
    if (typeof window !== "undefined") {
      const isPWA =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;

      setIsStandalone(isPWA);
      if (isPWA) return;

      // Check if the user dismissed the prompt within the last 30 minutes.
      const lastDismissed = localStorage.getItem("maison_pwa_dismissed");
      if (lastDismissed) {
        const minutesPassed = (Date.now() - Number(lastDismissed)) / (1000 * 60);
        if (minutesPassed < 30) {
          return;
        }
      }

      // Detect iOS devices to show appropriate installation instructions.
      const userAgent = window.navigator.userAgent.toLowerCase();
      const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
      setIsIOS(isIosDevice);

      // Listen for the beforeinstallprompt event to capture the install prompt.
      const handleBeforeInstallPrompt = (e: Event) => {
        e.preventDefault();
        setDeferredPrompt(e as BeforeInstallPromptEvent);

        // Show the prompt unless dismissed within the cooldown period.
        const checkDismiss = localStorage.getItem("maison_pwa_dismissed");
        if (!checkDismiss || (Date.now() - Number(checkDismiss)) / (1000 * 60) >= 30) {
          setShowPrompt(true);
        }
      };

      window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

      // Fallback: show the prompt after a 2-second delay if no beforeinstallprompt event fired.
      const timer = setTimeout(() => {
        const checkAgain = localStorage.getItem("maison_pwa_dismissed");
        if (checkAgain) {
          const minutes = (Date.now() - Number(checkAgain)) / (1000 * 60);
          if (minutes < 30) return;
        }
        setShowPrompt(true);
      }, 2000);

      return () => {
        window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
        clearTimeout(timer);
      };
    }
  }, []);

  // Dismisses the prompt and records the dismissal time in localStorage.
  const handleDismiss = () => {
    setShowPrompt(false);
    setShowGuideModal(false);
    localStorage.setItem("maison_pwa_dismissed", String(Date.now()));
  };

  // Triggers the native install prompt or opens the guide modal for iOS.
  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        handleDismiss();
      }
      setDeferredPrompt(null);
    } else {
      // For iOS or browsers that don't support the native prompt, show the guide modal.
      setShowGuideModal(true);
    }
  };

  // If the prompt is not visible or the app is already installed, render nothing.
  if (!showPrompt || isStandalone) return null;

  return (
    <>
      {/* Main install prompt card */}
      <div className="fixed bottom-20 md:bottom-8 left-4 right-4 sm:left-auto sm:right-8 sm:max-w-sm bg-[var(--card-bg)]/95 backdrop-blur-md border border-[var(--gold)]/50 p-4 rounded-2xl shadow-2xl z-[9999] font-sans text-left animate-slidein select-none">
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute top-2.5 right-2.5 text-[var(--muted)] hover:text-[var(--text)] p-1 cursor-pointer transition-colors"
          aria-label={t("pwa.close_prompt", "Close Install Prompt")}
        >
          <X size={14} />
        </button>

        <div className="flex items-start gap-3">
          {/* App icon preview */}
          <div className="relative w-12 h-12 rounded-2xl border border-[var(--gold)]/40 bg-[var(--bg)] p-1.5 shrink-0 flex items-center justify-center shadow-md overflow-hidden">
            {pwaIcon ? (
              <SmartImage src={pwaIcon} alt={brandName} width={48} height={48} className="object-contain w-full h-full" />
            ) : (
              <Smartphone size={22} className="text-[var(--gold)] animate-pulse" />
            )}
          </div>

          <div className="space-y-1 pr-4 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block">
                {t("pwa.official_app", "Official App Available")}
              </span>
              <Sparkles size={10} className="text-[var(--gold)]" />
            </div>
            <h4 className="font-serif text-sm font-bold text-[var(--text)] truncate">
              {t("pwa.install_app", "Install {brand} App").replace("{brand}", brandName)}
            </h4>
            <p className="text-[10px] text-[var(--muted)] font-light leading-relaxed">
              {isIOS
                ? t("pwa.description_ios", "Tap the Share icon in Safari browser and select 'Add to Home Screen'.")
                : t("pwa.description_android", "Install on your phone for faster access and offline shopping.")}
            </p>
          </div>
        </div>

        <div className="mt-3.5 pt-3 border-t border-[var(--border)]/50 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleDismiss}
            className="text-[9px] uppercase tracking-wider font-bold text-[var(--muted)] hover:text-[var(--text)] px-2 py-1 cursor-pointer"
          >
            {t("pwa.not_now", "No Thanks")}
          </button>

          {isIOS ? (
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="flex items-center gap-1 text-[9px] uppercase font-bold text-[var(--gold)] bg-[var(--gold)]/10 px-3 py-1.5 rounded-lg border border-[var(--gold)]/30 cursor-pointer hover:bg-[var(--gold)]/20 transition-colors"
            >
              <Share2 size={11} /> {t("pwa.tap_share", "Tap Share ➔ Add to Home")}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleInstallClick}
              className="px-4 py-2 bg-[var(--gold)] text-black hover:bg-white text-[9px] font-bold uppercase tracking-widest rounded-xl transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-1.5"
            >
              <Download size={11} /> {t("pwa.install", "Install App")}
            </button>
          )}
        </div>
      </div>

      {/* Installation guide modal with platform-specific instructions */}
      {showGuideModal && (
        <div
          onClick={handleDismiss}
          className="fixed inset-0 bg-black/85 backdrop-blur-md z-[99999] flex items-center justify-center p-4 animate-fadein font-sans select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--card-bg)] border border-[var(--gold)]/50 rounded-3xl p-6 md:p-8 w-full max-w-md shadow-2xl relative text-left space-y-5"
          >
            <button
              type="button"
              onClick={handleDismiss}
              className="absolute top-5 right-5 text-[var(--muted)] hover:text-white cursor-pointer w-8 h-8 rounded-full bg-[var(--bg)] border border-[var(--border)] flex items-center justify-center"
              aria-label="Close Modal"
            >
              <X size={16} />
            </button>

            <div className="text-center space-y-1">
              <div className="relative w-14 h-14 rounded-2xl bg-[var(--bg)] border border-[var(--gold)]/40 p-2 flex items-center justify-center mx-auto mb-2 shadow-lg overflow-hidden">
                {pwaIcon ? (
                  <SmartImage src={pwaIcon} alt={brandName} width={48} height={48} className="object-contain w-full h-full" />
                ) : (
                  <Smartphone size={24} className="text-[var(--gold)] animate-bounce" />
                )}
              </div>
              <span className="text-[8px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold block">
                {brandName} App Installation
              </span>
              <h3 className="font-serif text-lg font-bold text-[var(--text)]">
                {t("pwa.modal_title", "Install {brand} on Your Phone").replace("{brand}", brandName)}
              </h3>
            </div>

            <div className="space-y-3 bg-[var(--bg)]/60 p-4 rounded-2xl border border-[var(--border)]">
              <span className="text-[9px] uppercase font-extrabold text-[var(--gold)] tracking-wider block border-b border-[var(--border)]/40 pb-2">
                {isIOS
                  ? t("pwa.ios_guide_title", "📱 iPhone (iOS Safari) Guide:")
                  : t("pwa.android_guide_title", "📱 Android (Chrome) Easy Steps:")}
              </span>

              {isIOS ? (
                <div className="space-y-3 text-xs text-[var(--text)] font-light">
                  <div className="flex items-start gap-3">
                    <span className="w-5 h-5 rounded-full bg-[var(--gold)]/20 text-[var(--gold)] text-[10px] font-bold flex items-center justify-center shrink-0">1</span>
                    <p>{t("pwa.ios_step1", "Tap the Share icon at the bottom of Safari browser.")}</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-5 h-5 rounded-full bg-[var(--gold)]/20 text-[var(--gold)] text-[10px] font-bold flex items-center justify-center shrink-0">2</span>
                    <p>{t("pwa.ios_step2", "Scroll down and select 'Add to Home Screen'.")}</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-5 h-5 rounded-full bg-[var(--gold)]/20 text-[var(--gold)] text-[10px] font-bold flex items-center justify-center shrink-0">3</span>
                    <p>{t("pwa.ios_step3", "Tap 'Add' in the top right corner to save app to home screen.")}</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-xs text-[var(--text)] font-light">
                  <div className="flex items-start gap-3">
                    <span className="w-5 h-5 rounded-full bg-[var(--gold)]/20 text-[var(--gold)] text-[10px] font-bold flex items-center justify-center shrink-0">1</span>
                    <p>{t("pwa.android_step1", "Tap the Three Dots (⋮) menu icon at top right.")}</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-5 h-5 rounded-full bg-[var(--gold)]/20 text-[var(--gold)] text-[10px] font-bold flex items-center justify-center shrink-0">2</span>
                    <p>{t("pwa.android_step2", "Select 'Install app' or 'Add to Home screen'.")}</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-5 h-5 rounded-full bg-[var(--gold)]/20 text-[var(--gold)] text-[10px] font-bold flex items-center justify-center shrink-0">3</span>
                    <p>{t("pwa.android_step3", "Confirm 'Install' to save app to home screen.")}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 text-[9px] text-[var(--muted)] font-mono justify-center">
              <ShieldCheck size={14} className="text-green-500" />
              <span>{t("pwa.verified_app", "100% Insured & Verified PWA Web App")}</span>
            </div>

            <button
              type="button"
              onClick={handleDismiss}
              className="w-full py-3 bg-[var(--gold)] text-black font-bold uppercase tracking-widest text-[9px] rounded-xl hover:bg-white transition-colors cursor-pointer"
            >
              {t("pwa.close_guide", "Close Guide")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
