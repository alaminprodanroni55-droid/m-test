// components/FooterTrustStrip.tsx
// This client component renders a horizontal strip of trust badges (guarantees)
// in the footer. It displays either the default 3 badges (Secure Checkout,
// Insured Delivery, Easy Returns) or custom badges configured via store settings.
// The strip includes golden divider lines and uses Next.js Image for custom logos
// with dark mode support. It caches badges in localStorage for fast subsequent loads
// and includes haptic feedback on mobile interactions.

"use client";

/** Store Trust Badges & Guarantee Strip */

import type { FC } from "react";
import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Lock, Truck, RotateCcw, ShieldCheck, Sparkles, Award, Globe } from "lucide-react";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import { localizeStoreTrustBadges } from "@/lib/i18n-content";
import type { TrustBadgeItem } from "@/types/ecommerce";

// Default set of 3 universal trust badges used as fallback.
export const UNIVERSAL_3_BADGES: TrustBadgeItem[] = [
  {
    id: "secure",
    iconName: "Lock",
    label: "Guaranteed Checkout",
    description: "256-bit SSL encrypted & secure",
    customLogoUrl: null,
  },
  {
    id: "shipping",
    iconName: "Truck",
    label: "Insured Delivery",
    description: "Complimentary express shipping",
    customLogoUrl: null,
  },
  {
    id: "returns",
    iconName: "RotateCcw",
    label: "Easy Returns",
    description: "14-day hassle-free return policy",
    customLogoUrl: null,
  },
];

// Renders the appropriate icon for a trust badge based on the icon name.
function renderBadgeIcon(iconName: string) {
  switch (iconName) {
    case "Lock":
      return <Lock size={20} className="text-[var(--gold)]" aria-hidden="true" />;
    case "Truck":
      return <Truck size={20} className="text-[var(--gold)]" aria-hidden="true" />;
    case "RotateCcw":
      return <RotateCcw size={20} className="text-[var(--gold)]" aria-hidden="true" />;
    case "ShieldCheck":
      return <ShieldCheck size={20} className="text-[var(--gold)]" aria-hidden="true" />;
    case "Sparkles":
      return <Sparkles size={20} className="text-[var(--gold)]" aria-hidden="true" />;
    case "Award":
      return <Award size={20} className="text-[var(--gold)]" aria-hidden="true" />;
    case "Globe":
      return <Globe size={20} className="text-[var(--gold)]" aria-hidden="true" />;
    default:
      return <ShieldCheck size={20} className="text-[var(--gold)]" aria-hidden="true" />;
  }
}

interface FooterTrustStripProps {
  initialBadges?: TrustBadgeItem[];
  className?: string;
}

export const FooterTrustStrip: FC<FooterTrustStripProps> = ({
  initialBadges,
  className = "",
}) => {
  const { storeSettings } = useProducts();
  const { t, language } = useTranslation();

  // The default badge labels are seeded in English; translate them via the
  // locale dictionaries while keeping custom admin badges untouched.
  const localizedTrustLabel = (label: string) => {
    const key = (label || "").trim().toLowerCase();
    if (key === "guaranteed checkout") return t("footer.trustSecureLabel", "Guaranteed Checkout");
    if (key === "insured delivery") return t("footer.trustShippingLabel", "Insured Delivery");
    if (key === "easy returns") return t("footer.trustReturnsLabel", "Easy Returns");
    return label;
  };

  const localizedTrustDesc = (desc: string) => {
    const key = (desc || "").trim().toLowerCase();
    if (key === "256-bit ssl encrypted & secure")
      return t("footer.trustSecureDesc", "256-bit SSL encrypted & secure");
    if (key === "complimentary express shipping")
      return t("footer.trustShippingDesc", "Complimentary express shipping");
    if (key === "14-day hassle-free return policy")
      return t("footer.trustReturnsDesc", "14-day hassle-free return policy");
    return desc;
  };

  // State for trust badges, initialized from props or the default. The
  // localStorage cache is only read after mount — reading it during the first
  // render would diverge from the server HTML and break hydration.
  const [badges, setBadges] = useState<TrustBadgeItem[]>(() =>
    initialBadges && initialBadges.length > 0 ? initialBadges : UNIVERSAL_3_BADGES
  );

  // Provides haptic feedback on supported mobile devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  // Sync badges with store settings and update the localStorage cache; when no
  // config exists, fall back to the cached badges after mount so repeat visits
  // show the admin's badges instantly without breaking hydration.
  useEffect(() => {
    if (storeSettings?.trustBadgesConfig) {
      try {
        const parsed = typeof storeSettings.trustBadgesConfig === "string"
          ? JSON.parse(storeSettings.trustBadgesConfig)
          : storeSettings.trustBadgesConfig;

        if (Array.isArray(parsed) && parsed.length > 0) {
          setBadges(parsed);
          if (typeof window !== "undefined") {
            localStorage.setItem("maison_cached_trust_badges", JSON.stringify(parsed));
          }
        }
      } catch (e) {
        console.error("Failed to parse trust badges config:", e);
      }
      return;
    }

    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("maison_cached_trust_badges");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) setBadges(parsed);
        }
      } catch (_e) {}
    }
  }, [storeSettings?.trustBadgesConfig]);

  return (
    <section
      aria-label={t("footer.trustAria", "Store Guarantees and Trust Badges")}
      className={`relative w-full overflow-hidden bg-[var(--card-bg)]/20 border-y border-[var(--gold)]/20 font-sans select-none animate-fadein ${className}`}
    >
      {/* Decorative golden laser lines at top and bottom */}
      <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent opacity-40 pointer-events-none" />
      <div className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent opacity-40 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 lg:px-20 py-6 md:py-8">
        {/* WCAG 2.1 AAA semantic list container */}
        <div
          role="list"
          className={`grid gap-6 md:gap-8 text-center items-center ${
            badges.length === 3
              ? "grid-cols-1 sm:grid-cols-3"
              : badges.length === 2
              ? "grid-cols-1 sm:grid-cols-2"
              : "grid-cols-2 md:grid-cols-4"
          }`}
        >
          {localizeStoreTrustBadges(storeSettings, language, badges).map((badge, idx) => (
            <div
              key={badge.id || idx}
              role="listitem"
              onClick={triggerHaptic}
              className="flex flex-col items-center gap-2 group p-2 rounded-2xl transition-all duration-300 hover:bg-[var(--card-bg)]/50 cursor-default"
            >
              {/* Icon or dark-mode optimized Next.js image for custom logos */}
              <div className="group-hover:scale-110 transition-transform duration-300 flex items-center justify-center min-h-[28px]">
                {badge.customLogoUrl ? (
                  <div className="relative h-7 w-20 shrink-0 flex items-center justify-center">
                    <Image
                      src={badge.customLogoUrl}
                      alt={badge.label}
                      fill
                      sizes="80px"
                      className="object-contain filter grayscale opacity-75 dark:invert dark:opacity-90 group-hover:grayscale-0 group-hover:opacity-100 dark:group-hover:invert-0 transition-all duration-300"
                    />
                  </div>
                ) : (
                  renderBadgeIcon(badge.iconName)
                )}
              </div>

              {/* Badge title */}
              <span className="text-[9.5px] sm:text-[10px] md:text-[10.5px] uppercase tracking-wider font-bold text-[var(--text)] group-hover:text-[var(--gold)] transition-colors leading-snug">
                {localizedTrustLabel(badge.label)}
              </span>

              {/* Badge subtitle */}
              {badge.description && (
                <span className="text-[8px] sm:text-[8.5px] text-[var(--muted)] font-light tracking-wide max-w-[200px] leading-relaxed">
                  {localizedTrustDesc(badge.description)}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FooterTrustStrip;
