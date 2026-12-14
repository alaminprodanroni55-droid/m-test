// components/VIPNewsletter.tsx
// High-conversion lead capture component that offers a discount voucher
// in exchange for an email subscription. The coupon is automatically
// stored in localStorage and applied during checkout.

"use client";

import { ApiError, postJson } from "@/lib/api/client";
import { NewsletterResponseSchema } from "@/lib/api/schemas";
import type { NewsletterRequest } from "@/lib/api/schemas";
import type { FC } from "react";
import React, { useState, useCallback } from "react";
import Link from "next/link";
import { Mail, Sparkles, ShieldCheck, ArrowRight, Copy, Check, Tag, Lock } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import { localizeText } from "@/lib/i18n-content";
import type { StoreSettings } from "@/types/ecommerce";
import type { Coupon } from "@/context/ProductsContext";

interface VIPNewsletterProps {
  storeSettings?: StoreSettings | null;
  coupons?: Coupon[];
  title?: string;
  subtitle?: string;
  description?: string;
}

export const VIPNewsletter: FC<VIPNewsletterProps> = ({
  storeSettings: propStoreSettings,
  coupons: propCoupons,
  title,
  subtitle,
  description,
}) => {
  const { storeSettings: contextStoreSettings, coupons: contextCoupons } = useProducts();
  const { t, language } = useTranslation();

  const hasValue = (v?: string | null) => !!(v && v.trim());

  // Server props take priority for hydration to avoid flash of incorrect content.
  const storeSettings = propStoreSettings || contextStoreSettings;
  const coupons = propCoupons || contextCoupons;

  const brandName = storeSettings?.storeName || "Maison";
  const currency = storeSettings?.currencySymbol || "$";

  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [grantData, setGrantData] = useState<{ promoCode: string; discountPercent: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const { showToast } = useFeedback();

  // Triggers haptic feedback for supported devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  // Resolves the actual discount value from the configured coupon code.
  // Falls back to a default label if the coupon is not found; an empty
  // configured code means the voucher grant is disabled.
  const voucherConfigured = hasValue(storeSettings?.newsletterCouponCode);
  const activeCouponCode = storeSettings?.newsletterCouponCode || "WELCOME10";
  const assignedCoupon = coupons?.find(
    (c: Coupon) => c.code.toUpperCase() === activeCouponCode.toUpperCase()
  );

  const activeDiscountLabel = assignedCoupon
    ? assignedCoupon.discountType === "percentage"
      ? `${assignedCoupon.value}%`
      : `${currency}${assignedCoupon.value}`
    : voucherConfigured
      ? "10%"
      : "";

  // Per-language overrides from the store-setting translations column win
  // over the English base values; empty overrides fall back to the base.
  const localizedTitle = localizeText(storeSettings, language, "newsletterTitle", "");
  const localizedSubtitle = localizeText(storeSettings, language, "newsletterSubtitle", "");
  const localizedDesc = localizeText(storeSettings, language, "newsletterDesc", "");
  const localizedCta = localizeText(storeSettings, language, "newsletterCtaText", "");

  // Replace placeholders in the copy with actual brand and discount values.
  // Admin seeds English defaults when settings are saved (v1.3.8 guard pattern):
  // those defaults are treated as unset so the locale dictionary can translate.
  const configTitle = localizedTitle || title || storeSettings?.newsletterTitle;
  const titleUnset =
    !hasValue(configTitle) ||
    configTitle!.trim() === "Unlock 10% Off Your First Order";
  const displayTitle = titleUnset
    ? voucherConfigured
      ? t("home.vipNewsletter.title", "Unlock {discount} Off Your First Order").replace(
          "{discount}",
          activeDiscountLabel
        )
      : t("home.vipNewsletter.titleNoPromo", "Join the {brand} VIP Circle").replace("{brand}", brandName)
    : configTitle!.replace(/10%/g, activeDiscountLabel);

  const configSubtitle = localizedSubtitle || subtitle || storeSettings?.newsletterSubtitle;
  const subtitleTemplate = configSubtitle?.trim();
  const subtitleUnset =
    !subtitleTemplate ||
    (subtitleTemplate === "La Maison VIP Privilege" && brandName === "Maison") ||
    subtitleTemplate === `${brandName} VIP Privilege`;
  const displaySubtitle = subtitleUnset
    ? t("home.vipNewsletter.subtitle", "{brand} VIP Privilege").replace("{brand}", brandName)
    : subtitleTemplate!.replace(/Maison/gi, brandName);

  const configDesc = localizedDesc || description || storeSettings?.newsletterDesc;
  const descTemplate = configDesc?.trim();
  const descUnset =
    !descTemplate ||
    descTemplate ===
      "Join our private circle to instantly receive a complimentary voucher code for your initial order." ||
    descTemplate === "Join our private circle...";
  const displayDesc = descUnset
    ? t(
        "home.vipNewsletter.description",
        "Join our private circle to instantly receive a complimentary voucher code for your initial order."
      )
    : descTemplate!.replace(/10%/g, activeDiscountLabel).replace(/Maison/gi, brandName);

  const configCta = (localizedCta || storeSettings?.newsletterCtaText || "").trim();
  const ctaText =
    configCta && configCta !== "Claim Discount"
      ? configCta
      : t("home.vipNewsletter.ctaClaim", "Claim Discount");

  // Handles email submission and coupon generation.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes("@") || !cleanEmail.includes(".")) {
      showToast(t("home.vipNewsletter.invalidEmail", "Please enter a valid email address."), "error");
      return;
    }

    setIsSubmitting(true);
    triggerHaptic();

    try {
      const data = await postJson("/api/newsletter", NewsletterResponseSchema, { email: cleanEmail } satisfies NewsletterRequest);

      setEmail("");
      triggerHaptic();

      // No voucher configured — the subscription succeeds without a coupon.
      if (!data.promoCode) {
        showToast(t("home.vipNewsletter.welcomeNoPromo", "Welcome to the VIP Circle!"), "success");
        return;
      }

      setGrantData({
        promoCode: data.promoCode,
        discountPercent: data.discountPercent ?? "",
      });

      // Pre-save the coupon to localStorage so it's ready for checkout.
      if (typeof window !== "undefined") {
        localStorage.setItem("maison_applied_coupon", data.promoCode);
      }

      showToast(
        t("home.vipNewsletter.grantedToast", "Congratulations! {code} voucher granted & saved for checkout!").replace(
          "{code}",
          data.promoCode
        ),
        "success"
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        showToast(t("home.vipNewsletter.alreadyMember", "You are already a member of our VIP Circle."), "error");
      } else {
        showToast(err instanceof ApiError ? err.message : t("home.vipNewsletter.subscriptionFailed", "Subscription failed. Try again."), "error");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Copies the promo code to clipboard and updates localStorage.
  const handleCopyCode = async () => {
    if (!grantData?.promoCode || typeof window === "undefined") return;

    try {
      await navigator.clipboard.writeText(grantData.promoCode);
    } catch {
      showToast(
        t("home.vipNewsletter.copyFailed", "Could not copy the code. Please copy it manually."),
        "error"
      );
      return;
    }

    try {
      localStorage.setItem("maison_applied_coupon", grantData.promoCode);
    } catch {}

    setCopied(true);
    triggerHaptic();
    showToast(
      t("home.vipNewsletter.copiedToast", "Promo code copied & saved for checkout!"),
      "success"
    );
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section className="relative w-full py-16 md:py-24 overflow-hidden bg-[var(--bg)] border-y border-[var(--gold)]/20 select-none font-sans text-left animate-fadein">
      {/* Background decorative gradients */}
      <div className="absolute inset-0 bg-black/5 dark:bg-white/5 pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent opacity-40 pointer-events-none" />
      <div className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent opacity-40 pointer-events-none" />

      <div className="relative z-10 max-w-3xl mx-auto px-6 md:px-8 text-center">
        {/* Subtitle badge with icon */}
        <div className="inline-flex items-center gap-1.5 px-4 py-1.5 border border-[var(--gold)]/30 rounded-full bg-[var(--gold)]/10 mb-6 shadow-sm">
          <Sparkles size={12} className="text-[var(--gold)] animate-pulse" />
          <span className="text-[8px] sm:text-[8.5px] uppercase tracking-[0.25em] text-[var(--gold)] font-extrabold">
            {displaySubtitle}
          </span>
        </div>

        {/* Dynamic headline with discount placeholder replaced */}
        <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl font-normal text-[var(--text)] tracking-wide leading-tight">
          {displayTitle}
        </h2>

        <p className="text-xs md:text-sm text-[var(--muted)] font-light leading-relaxed max-w-2xl mx-auto mt-4">
          {displayDesc}
        </p>

        {/* Display the voucher card after successful subscription */}
{grantData ? (
  <div className="mt-8 p-4 sm:p-6 md:p-8 bg-[var(--card-bg)] border border-[var(--gold)]/50 rounded-3xl max-w-md mx-auto shadow-2xl animate-fadein space-y-4 text-center">
    <div className="flex items-center justify-center gap-2 text-[var(--gold)] font-bold text-xs uppercase tracking-wider">
      <Tag size={16} />
      <span>{t("home.vipNewsletter.voucherHeading", "Your Exclusive Welcome Voucher")}</span>
    </div>

    <div className="p-3.5 sm:p-4 bg-[var(--bg)] border border-dashed border-[var(--gold)]/60 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-inner">
      <div className="text-center sm:text-left font-mono min-w-0 w-full sm:w-auto">
        <span className="text-[7.5px] sm:text-[8px] uppercase text-[var(--muted)] font-sans font-bold block mb-0.5">
          {t("home.vipNewsletter.usePromoCodeLabel", "Use Promo Code:")}
        </span>
        <span className="text-lg sm:text-2xl font-black text-[var(--gold)] tracking-wider sm:tracking-widest block truncate">
          {grantData.promoCode}
        </span>
      </div>

      <button
        type="button"
        onClick={handleCopyCode}
        className="w-full sm:w-auto px-4 py-2.5 bg-[var(--gold)] text-black hover:bg-white font-bold text-[9px] uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shrink-0 shadow-md"
      >
        {copied ? <Check size={12} className="text-green-700 font-bold" /> : <Copy size={12} />}
        <span>{copied ? t("home.vipNewsletter.copied", "Copied & Saved!") : t("home.vipNewsletter.copyCode", "Copy Code")}</span>
      </button>
    </div>

    <p className="text-[9.5px] text-[var(--muted)] leading-relaxed font-light">
      {t("home.vipNewsletter.grantPrefix", "This code grants")}{" "}
      <strong>
        {t("home.vipNewsletter.discountOff", "{discount} Off").replace("{discount}", grantData.discountPercent)}
      </strong>{" "}
      {t("home.vipNewsletter.grantSuffix", "on your order. Pre-applied to your checkout session!")}
    </p>

    <Link
      href="/shop"
      onClick={triggerHaptic}
      className="block w-full py-3.5 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-bold text-[10px] uppercase tracking-widest rounded-xl transition-all border border-transparent hover:border-[var(--gold)] active:scale-95 shadow-md"
    >
      {t("home.vipNewsletter.shopCollection", "Shop Collection Now ➔")}
    </Link>
  </div>
) : (
          /* Subscription form with autofill and accessibility support */
          <form onSubmit={handleSubmit} className="mt-8 flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
            <div className="flex-1 relative">
              <label htmlFor="vip-newsletter-email" className="sr-only">
                {t("home.vipNewsletter.emailSrLabel", "Email address for VIP Circle membership")}
              </label>
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)] pointer-events-none" />
              <input
                id="vip-newsletter-email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t(
                  "home.vipNewsletter.emailPlaceholder",
                  "ENTER YOUR EMAIL ADDRESS..."
                )}
                required
                autoComplete="email"
                inputMode="email"
                aria-label={t("home.vipNewsletter.emailAriaLabel", "Email address for VIP Circle")}
                className="w-full bg-[var(--card-bg)] border border-[var(--border)] focus:border-[var(--gold)] rounded-xl px-4 py-3.5 pl-10 text-xs text-[var(--text)] placeholder-[var(--muted)]/60 focus:outline-none transition-colors shadow-sm font-medium"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-8 py-3.5 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-sans text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer whitespace-nowrap active:scale-95 shadow-md border border-transparent hover:border-[var(--gold)]"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                  {t("home.vipNewsletter.processing", "Processing...")}
                </span>
              ) : (
                <>
                  {ctaText} <ArrowRight size={12} />
                </>
              )}
            </button>
          </form>
        )}

        {/* Trust and security badges */}
        <div className="flex flex-wrap justify-center gap-4 md:gap-8 mt-8 text-[9px] text-[var(--muted)] uppercase tracking-wider font-semibold">
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={13} className="text-[var(--gold)]" /> {t("home.vipNewsletter.badgeInstantVoucher", "Instant Voucher")}
          </span>
          <span className="flex items-center gap-1.5">
            <Mail size={13} className="text-[var(--gold)]" /> {t("home.vipNewsletter.badgePriorityDrops", "Priority Drops")}
          </span>
          <span className="flex items-center gap-1.5">
            <Lock size={12} className="text-green-500" /> {t("home.vipNewsletter.badgePrivacy", "100% Privacy Protected")}
          </span>
        </div>
      </div>
    </section>
  );
};

export default VIPNewsletter;
