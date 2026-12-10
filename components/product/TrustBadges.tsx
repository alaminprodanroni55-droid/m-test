"use client";

import { Award, Globe, Lock, RotateCcw, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { localizeStoreTrustBadges, localizeTrustBadgeList } from "@/lib/i18n-content";
import type { Product, StoreSettings, TrustBadgeItem } from "@/types/ecommerce";
import SmartImage from "@/components/ui/SmartImage";

interface TrustBadgesProps {
  product: Product;
  storeSettings: StoreSettings | null;
}

export function TrustBadges({ product, storeSettings }: TrustBadgesProps) {
  const { t, language } = useTranslation();

    let activeBadges: TrustBadgeItem[] = [];
    if (product.customTrustBadges) {
      try {
        const parsed = typeof product.customTrustBadges === "string" 
          ? JSON.parse(product.customTrustBadges) 
          : product.customTrustBadges;
        if (Array.isArray(parsed) && parsed.length > 0) {
          activeBadges = localizeTrustBadgeList(product, language, parsed);
        }
      } catch (_e) {}
    }

    const globalTrustBadges = storeSettings?.trustBadgesConfig;
    if (activeBadges.length === 0 && globalTrustBadges) {
      try {
        const parsedGlobal = typeof globalTrustBadges === "string"
          ? JSON.parse(globalTrustBadges)
          : globalTrustBadges;
        if (Array.isArray(parsedGlobal) && parsedGlobal.length > 0) {
          activeBadges = localizeStoreTrustBadges(storeSettings, language, parsedGlobal);
        }
      } catch (_e) {}
    }

    if (activeBadges.length === 0) {
      activeBadges = [
        { id: "1", iconName: "Lock", label: "Guaranteed Checkout", description: "256-bit SSL Encrypted" },
        { id: "2", iconName: "Truck", label: "Insured Delivery", description: "Complimentary express shipping" },
        { id: "3", iconName: "RotateCcw", label: "Easy Returns", description: "14-day hassle-free return policy" },
      ];
    }

    // Icon name is matched loosely (substring) so admins can store either
    // "ShieldCheck" or "shield" and still get the right glyph.
    const localizedBadgeLabel = (label: string) => {
      const key = (label || "").trim();
      if (key === "Guaranteed Checkout") return t("pdp.badgeCheckoutLabel", "Guaranteed Checkout");
      if (key === "Insured Delivery") return t("pdp.badgeDeliveryLabel", "Insured Delivery");
      if (key === "Easy Returns") return t("pdp.badgeReturnsLabel", "Easy Returns");
      return label;
    };
    const localizedBadgeDesc = (desc: string) => {
      const key = (desc || "").trim();
      if (key === "256-bit SSL Encrypted") return t("pdp.badgeCheckoutDesc", "256-bit SSL Encrypted");
      if (key === "Complimentary express shipping") return t("pdp.badgeDeliveryDesc", "Complimentary express shipping");
      if (key === "14-day hassle-free return policy") return t("pdp.badgeReturnsDesc", "14-day hassle-free return policy");
      return desc;
    };
    const renderBadgeIcon = (iconName: string) => {
      const name = (iconName || "").toLowerCase();
      if (name.includes("shield")) return <ShieldCheck size={16} className="text-[var(--gold)]" />;
      if (name.includes("lock")) return <Lock size={16} className="text-[var(--gold)]" />;
      if (name.includes("truck")) return <Truck size={16} className="text-[var(--gold)]" />;
      if (name.includes("return") || name.includes("rotate")) return <RotateCcw size={16} className="text-[var(--gold)]" />;
      if (name.includes("sparkle")) return <Sparkles size={16} className="text-[var(--gold)]" />;
      if (name.includes("award")) return <Award size={16} className="text-[var(--gold)]" />;
      if (name.includes("globe")) return <Globe size={16} className="text-[var(--gold)] animate-pulse" />;
      return <ShieldCheck size={16} className="text-[var(--gold)]" />;
    };

    return (
      <div className={`grid gap-3 border border-[var(--border)] bg-[var(--card-bg)]/40 p-4.5 rounded-3xl text-center select-none shadow-sm ${
        activeBadges.length === 1
          ? "grid-cols-1"
          : activeBadges.length === 2
          ? "grid-cols-2"
          : activeBadges.length === 4
          ? "grid-cols-2 sm:grid-cols-4"
          : "grid-cols-3"
      }`}>
        {activeBadges.map((badge, bIdx) => (
          <div key={badge.id || bIdx} className="flex flex-col items-center gap-1.5 text-[var(--text)]">
            {badge.customLogoUrl ? (
              <SmartImage src={badge.customLogoUrl} alt={badge.label} width={40} height={40} className="h-5 w-auto object-contain my-0.5 filter grayscale hover:grayscale-0 transition-all" />
            ) : (
              renderBadgeIcon(badge.iconName)
            )}

            <span className="text-[8.5px] uppercase tracking-widest font-bold text-[var(--text)]">
              {localizedBadgeLabel(badge.label)}
            </span>
            {badge.description && (
              <span className="text-[7px] sm:text-[7.5px] text-[var(--muted)] font-light block leading-tight">
                {localizedBadgeDesc(badge.description)}
              </span>
            )}
          </div>
        ))}
      </div>
    );
}
