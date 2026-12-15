// components/Footer.tsx
// This component renders the store's footer, including brand profile, navigation columns,
// social media links, payment gateways, trust badges, and a newsletter subscription form.
// It supports dynamic content from store settings (logos, navigation, social links, payment badges)
// and is fully WCAG AAA compliant with semantic HTML and keyboard accessibility.

"use client";

import { ApiError, postJson } from "@/lib/api/client";
import { NewsletterResponseSchema } from "@/lib/api/schemas";
import type { NewsletterRequest } from "@/lib/api/schemas";
import type { FC} from "react";
import React, { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { FooterTrustStrip } from "./FooterTrustStrip";
import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";
import { Facebook, Instagram, Twitter, Youtube, Linkedin, Lock } from "lucide-react";
import type { StoreSettings } from "@/types/ecommerce";
import { localizeText, localizeFooterNav } from "@/lib/i18n-content";
import { isSafeFooterHref, normalizeFooterNavColumns } from "@/lib/footer-nav";
import SmartImage from "@/components/ui/SmartImage";

interface SocialLinkItem {
  name: string;
  url: string;
  iconUrl?: string;
}

interface PaymentBadgeItem {
  name: string;
  badgeText?: string;
  logoUrl?: string;
}

interface FooterNavLink {
  label: string;
  href: string;
  openInNewTab?: boolean;
}

interface FooterNavColumn {
  title: string;
  links: FooterNavLink[];
}

interface FooterProps {
  storeSettings?: StoreSettings | null;
}

// Renders a social media icon, either from a custom icon URL or a built-in vector.
// Falls back to a text fallback if the image fails to load or no matching vector is found.
function renderSocialIcon(
  item: SocialLinkItem,
  isImageBroken: boolean,
  onImageError: () => void
) {
  if (item.iconUrl && item.iconUrl.trim() && !isImageBroken) {
    return (
      <div className="relative w-4 h-4 shrink-0 flex items-center justify-center">
        <SmartImage
          src={item.iconUrl}
          alt={item.name}
          sizes="16px"
          onError={onImageError}
          className="object-contain filter grayscale opacity-80 dark:invert dark:opacity-90 group-hover/soc:grayscale-0 group-hover/soc:opacity-100 dark:group-hover/soc:invert-0 transition-all duration-300"
        />
      </div>
    );
  }

  const n = (item.name || "").toLowerCase();

  if (n.includes("facebook") || n.includes("fb")) return <Facebook size={15} />;
  if (n.includes("instagram") || n.includes("insta") || n.includes("ig")) return <Instagram size={15} />;
  if (n.includes("twitter") || n.includes("x.com") || n === "x") return <Twitter size={15} />;
  if (n.includes("youtube") || n.includes("yt")) return <Youtube size={15} />;
  if (n.includes("linkedin")) return <Linkedin size={15} />;

  // WhatsApp official vector
  if (n.includes("whatsapp") || n.includes("wa")) {
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
        <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.79 14.12c-.24.68-1.4 1.28-1.92 1.36-.5.08-1.13.12-3.64-.91-3.21-1.31-5.26-4.57-5.42-4.78-.16-.21-1.28-1.7-1.28-3.24 0-1.54.81-2.3 1.1-2.61.28-.31.62-.39.83-.39.21 0 .42.01.6.02.19.01.45-.07.7.54.26.63.88 2.14.96 2.3.08.16.13.35.03.56-.1.21-.16.34-.31.52-.16.18-.33.4-.47.54-.16.16-.33.33-.14.65.19.32.84 1.38 1.8 2.24 1.24 1.1 2.29 1.45 2.61 1.61.32.16.51.13.7-.08.19-.21.81-.94 1.02-1.26.21-.32.43-.27.72-.16.29.11 1.84.87 2.16 1.03.32.16.53.24.61.37.08.13.08.77-.16 1.45z" />
      </svg>
    );
  }

  // TikTok official vector
  if (n.includes("tiktok")) {
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.88 2.89 2.89 0 0 1-2.88-2.88 2.89 2.89 0 0 1 2.88-2.88c.29 0 .56.04.82.11V9.41a6.33 6.33 0 0 0-.82-.05A6.33 6.33 0 0 0 3 15.69 6.33 6.33 0 0 0 9.33 22a6.33 6.33 0 0 0 6.33-6.31V8.6a8.28 8.28 0 0 0 4.93 1.54V6.69z" />
      </svg>
    );
  }

  // Pinterest official vector
  if (n.includes("pinterest") || n.includes("pin")) {
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-3.66 19.31c-.04-.84-.08-2.14.02-3.07l.63-2.67s-.16-.32-.16-.8c0-.75.43-1.31.98-1.31.46 0 .68.35.68.76 0 .46-.3 1.16-.45 1.8-.13.54.27.98.8.98 1 0 1.76-1.05 1.76-2.57 0-1.34-.96-2.28-2.34-2.28-1.6 0-2.54 1.2-2.54 2.44 0 .48.19.99.42 1.27.05.06.05.11.04.17l-.15.65c-.02.1-.09.13-.19.08-1.07-.5-1.74-2.06-1.74-3.32 0-2.7 1.96-5.18 5.66-5.18 2.97 0 5.28 2.12 5.28 4.95 0 2.95-1.86 5.33-4.44 5.33-.87 0-1.68-.45-1.96-.98l-.54 2.05c-.19.74-.71 1.66-1.06 2.22A10 10 0 1 0 12 2z" />
      </svg>
    );
  }

  // Telegram official vector
  if (n.includes("telegram") || n.includes("tg")) {
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
      </svg>
    );
  }

  return <span className="text-[9px] font-bold uppercase font-mono">{item.name?.slice(0, 2) || "SO"}</span>;
}

// Renders a payment method logo, either from a custom logo URL or a built-in vector.
// Falls back to a text representation if the image fails to load or no vector is available.
function renderPaymentLogo(
  item: PaymentBadgeItem,
  isImageBroken: boolean,
  onImageError: () => void
) {
  if (item.logoUrl && item.logoUrl.trim() && !isImageBroken) {
    return (
      <SmartImage
        src={item.logoUrl}
        alt={item.name}
        width={40}
        height={40}
        onError={onImageError}
        className="h-4 sm:h-5 w-auto object-contain filter grayscale hover:grayscale-0 dark:invert dark:hover:invert-0 transition-all duration-300"
      />
    );
  }

  const n = (item.name || "").toLowerCase();
  const b = (item.badgeText || "").toLowerCase();

  // Visa
  if (n.includes("visa") || b.includes("visa")) {
    return (
      <span className="font-serif italic font-black text-xs sm:text-sm tracking-wider text-blue-600 dark:text-blue-400 select-none">
        VISA
      </span>
    );
  }

  // Mastercard (dual-circle)
  if (n.includes("mastercard") || n.includes("mc") || b.includes("mc")) {
    return (
      <div className="flex items-center -space-x-2" title="Mastercard">
        <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-red-600 opacity-90 inline-block shadow-sm" />
        <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-amber-500 opacity-90 inline-block shadow-sm" />
      </div>
    );
  }

  // American Express
  if (n.includes("amex") || n.includes("american") || b.includes("amex")) {
    return (
      <span className="px-1.5 py-0.5 bg-blue-700 text-white rounded font-mono font-black text-[9px] tracking-tighter shadow-sm">
        AMEX
      </span>
    );
  }

  // PayPal
  if (n.includes("paypal") || b.includes("paypal")) {
    return (
      <span className="font-serif font-black italic text-xs sm:text-sm text-sky-600 dark:text-sky-400">
        Pay<span className="text-blue-700 dark:text-blue-300">Pal</span>
      </span>
    );
  }

  // Stripe
  if (n.includes("stripe") || b.includes("stripe")) {
    return (
      <span className="font-sans font-black text-xs sm:text-sm text-indigo-600 dark:text-indigo-400 tracking-tight">
        stripe
      </span>
    );
  }

  // Apple Pay
  if (n.includes("apple") || b.includes("apple") || b.includes("pay")) {
    return (
      <span className="font-sans font-bold text-[10px] sm:text-xs tracking-tight text-[var(--text)]">
        Pay
      </span>
    );
  }

  // Google Pay
  if (n.includes("google") || n.includes("gpay") || b.includes("gpay")) {
    return (
      <span className="font-sans font-extrabold text-[10px] sm:text-xs text-[var(--text)] tracking-tight">
        G<span className="text-blue-500">P</span><span className="text-red-500">a</span><span className="text-amber-500">y</span>
      </span>
    );
  }

  // Klarna Pay Later
  if (n.includes("klarna") || b.includes("klarna")) {
    return (
      <span className="font-sans font-black text-[10px] sm:text-xs text-pink-500 tracking-wider">
        Klarna.
      </span>
    );
  }

  return <span>{item.badgeText || item.name}</span>;
}

export const Footer: FC<FooterProps> = ({ storeSettings: propStoreSettings }) => {
  const { storeSettings: contextStoreSettings } = useProducts();
  const { showToast } = useFeedback();
  const { t, language } = useTranslation();

  // Hydrate from server props; fallback to context.
  const storeSettings = propStoreSettings || contextStoreSettings;

  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [brokenSocialIcons, setBrokenSocialIcons] = useState<Record<number, boolean>>({});
  const [brokenPaymentLogos, setBrokenPaymentLogos] = useState<Record<number, boolean>>({});

  // Provides haptic feedback on supported mobile devices.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  const brandName = storeSettings?.storeName || "MAISON";

  // Resolve navigation columns from store settings; fallback to default structure.
  const navColumns = useMemo<FooterNavColumn[]>(() => {
    const defaultExplore: FooterNavLink[] = [
      { label: t("footer.linkOurStory", "Our Story"), href: "/about" },
      { label: t("footer.linkShopCollection", "Shop Collection"), href: "/shop" },
      {
        label: t("footer.linkJournal", "{brand} Journal").replace("{brand}", brandName),
        href: "/blog",
      },
      { label: t("footer.linkMemberAccount", "My Member Account"), href: "/account" },
    ];

    const defaultServices: FooterNavLink[] = [
      { label: t("footer.linkContactSupport", "Contact Support"), href: "/contact" },
      { label: t("footer.linkFaqs", "FAQs & Support"), href: "/faq" },
      { label: t("footer.linkRefunds", "Refund & Return Policy"), href: "/refund" },
    ];

    if (storeSettings?.footerNavConfig) {
      try {
        // Supports both stringified JSON and already-parsed arrays. An
        // explicitly empty array is honored — the admin saved a footer with
        // no navigation columns — while only a missing config falls back to
        // the curated defaults.
        const parsed =
          typeof storeSettings.footerNavConfig === "string"
            ? JSON.parse(storeSettings.footerNavConfig)
            : storeSettings.footerNavConfig;

        if (Array.isArray(parsed)) {
          // Re-sanitized at render so legacy or hand-edited DB values can
          // never inject unsafe menu entries (same guard as the header).
          return localizeFooterNav(storeSettings, language, normalizeFooterNavColumns(parsed));
        }
      } catch (e) {
        console.warn("[Footer] Failed to parse footerNavConfig:", e);
      }
    }

    return [
      { title: t("footer.exploreTitle", "Explore"), links: defaultExplore },
      { title: t("footer.servicesTitle", "Services"), links: defaultServices },
    ];
  }, [storeSettings, brandName, t, language]);

  // Resolve social links from store settings; fallback to individual URL fields.
  // Entries without a URL — or with an unsafe href scheme — are dropped, so a
  // hand-edited "javascript:" payload can never reach a rendered link.
  const socialList = useMemo<SocialLinkItem[]>(() => {
    const withUrl = (list: SocialLinkItem[]) =>
      list.filter(
        (item) =>
          item &&
          typeof item.url === "string" &&
          item.url.trim() &&
          isSafeFooterHref(item.url)
      );

    const rawSocialConfig = storeSettings?.socialLinksConfig;
    if (rawSocialConfig) {
      try {
        const parsed = typeof rawSocialConfig === "string" ? JSON.parse(rawSocialConfig) : rawSocialConfig;
        if (Array.isArray(parsed) && parsed.length > 0) return withUrl(parsed as SocialLinkItem[]);
      } catch {}
    }

    const fallback: SocialLinkItem[] = [];
    if (storeSettings?.facebookUrl) fallback.push({ name: "Facebook", url: storeSettings.facebookUrl });
    if (storeSettings?.instagramUrl) fallback.push({ name: "Instagram", url: storeSettings.instagramUrl });
    if (storeSettings?.twitterUrl) fallback.push({ name: "Twitter / X", url: storeSettings.twitterUrl });
    return withUrl(fallback);
  }, [storeSettings]);

  // Resolve payment badges from store settings only. An unconfigured or
  // intentionally emptied list renders nothing — fabricated gateway claims
  // (Visa, PayPal, Klarna, …) must never appear without admin configuration.
  const paymentList = useMemo<PaymentBadgeItem[]>(() => {
    const rawPaymentConfig = storeSettings?.paymentBadgesConfig;
    if (rawPaymentConfig) {
      try {
        const parsed = typeof rawPaymentConfig === "string" ? JSON.parse(rawPaymentConfig) : rawPaymentConfig;
        if (Array.isArray(parsed)) {
          return (parsed as PaymentBadgeItem[]).filter(
            (p) => p && (p.name || p.badgeText || p.logoUrl)
          );
        }
      } catch {}
    }
    return [];
  }, [storeSettings]);

  // Handles newsletter subscription form submission.
  const handleSubscribe = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showToast(t("footer.invalidEmail", "Please enter a valid email address."), "error");
      return;
    }

    setIsSubmitting(true);
    triggerHaptic();

    try {
      const data = await postJson("/api/newsletter", NewsletterResponseSchema, { email: cleanEmail } satisfies NewsletterRequest);

      if (!data.promoCode) {
        showToast(t("footer.welcomeNoPromo", "🎉 Welcome to our VIP Circle!"), "success");
        setEmail("");
        return;
      }

      if (typeof window !== "undefined") {
        localStorage.setItem("maison_applied_coupon", data.promoCode);
      }
      showToast(
        t(
          "footer.welcomeToast",
          '🎉 Welcome! Voucher "{code}" ({discount} Off) granted & saved for checkout!'
        )
          .replace("{code}", data.promoCode)
          .replace("{discount}", data.discountPercent ?? ""),
        "success"
      );
      setEmail("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        showToast(t("footer.alreadyMember", "You are already a member of our VIP Circle."), "error");
      } else {
        showToast(err instanceof ApiError ? err.message : t("footer.subscribeError", "Error subscribing to newsletter."), "error");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const brandDesc =
    localizeText(
      storeSettings,
      language,
      "footerBrandDesc",
      storeSettings?.footerBrandDesc ||
        t(
          "footer.brandDesc",
          "Established on the philosophy of patience and precision. Crafting timeless heritage goods intended to last generations."
        )
    );
  const copyrightText =
    localizeText(
      storeSettings,
      language,
      "footerCopyrightText",
      storeSettings?.footerCopyrightText || t("footer.copyright", "reserves. All rights protected.")
    );

  return (
    <footer
      role="contentinfo"
      aria-label={t("footer.footerAria", "Store Footer & Information")}
      className="bg-[var(--card-bg)]/30 border-t border-[var(--border)]/40 pt-16 pb-24 md:pb-16 px-6 md:px-12 lg:px-20 text-left font-sans select-none animate-fadein"
    >
      {/* Universal trust badges strip */}
      <FooterTrustStrip />

      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8 pt-10">
        {/* Brand profile, dual logo, and social media (Column 1) */}
        <div className="md:col-span-4 flex flex-col gap-4">
          <Link
            href="/"
            onClick={triggerHaptic}
            className="select-none inline-block focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)] rounded-xl"
            aria-label={t("header.home_page_aria", "{brand} Home Page").replace("{brand}", brandName)}
          >
            {(storeSettings?.storeLogoUrl || storeSettings?.storeLogoDarkUrl) && !logoError ? (
              <div className="relative h-10 w-36 sm:h-12 sm:w-44">
                {storeSettings.storeLogoUrl && (
                  <Image
                    src={storeSettings.storeLogoUrl}
                    alt={brandName}
                    fill
                    sizes="176px"
                    onError={() => setLogoError(true)}
                    className={`object-contain object-left ${
                      storeSettings.storeLogoDarkUrl && storeSettings.storeLogoDarkUrl !== storeSettings.storeLogoUrl
                        ? "block dark:hidden"
                        : "block"
                    }`}
                    priority
                  />
                )}
                {storeSettings.storeLogoDarkUrl && storeSettings.storeLogoDarkUrl !== storeSettings.storeLogoUrl && (
                  <Image
                    src={storeSettings.storeLogoDarkUrl}
                    alt={brandName}
                    fill
                    sizes="176px"
                    onError={() => setLogoError(true)}
                    className="object-contain object-left hidden dark:block"
                    priority
                  />
                )}
              </div>
            ) : (
              <span className="font-serif text-lg md:text-xl tracking-[0.3em] uppercase font-bold text-[var(--text)]">
                {brandName}
              </span>
            )}
          </Link>

          <p className="text-[11px] text-[var(--muted)] leading-relaxed font-sans font-light max-w-xs">
            {brandDesc}
          </p>

          {/* Social channel links */}
          {socialList.length > 0 && (
            <nav
              aria-label={t("footer.socialChannelsAria", "Social media channels")}
              className="flex items-center gap-2.5 mt-2 flex-wrap"
            >
              {socialList.map((item: SocialLinkItem, idx: number) => (
                <a
                  key={idx}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={triggerHaptic}
                  className="group/soc p-2 bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)]/80 hover:text-[var(--gold)] rounded-xl transition-all active:scale-95 flex items-center justify-center shadow-sm"
                  aria-label={t("footer.visitChannelAria", "Visit our {name} channel").replace("{name}", item.name)}
                  title={item.name}
                >
                  {renderSocialIcon(
                    item,
                    Boolean(brokenSocialIcons[idx]),
                    () => setBrokenSocialIcons((prev) => ({ ...prev, [idx]: true }))
                  )}
                </a>
              ))}
            </nav>
          )}
        </div>

        {/* Dynamic navigation columns with open-in-new-tab support */}
        {navColumns.map((col: FooterNavColumn, idx: number) => (
          <div key={idx} className="md:col-span-2 flex flex-col gap-4">
            <h4 className="font-serif text-xs uppercase tracking-widest text-[var(--gold)] font-bold">
              {col.title}
            </h4>
            <nav
              className="flex flex-col gap-2.5"
              aria-label={t("footer.navColumnAria", "{title} navigation").replace("{title}", col.title)}
            >
              {col.links?.map((link: FooterNavLink, linkIdx: number) => (
                <Link
                  key={linkIdx}
                  href={link.href}
                  target={link.openInNewTab ? "_blank" : undefined}
                  rel={link.openInNewTab ? "noopener noreferrer" : undefined}
                  onClick={triggerHaptic}
                  className="text-[11px] text-[var(--muted)] hover:text-[var(--gold)] transition-colors font-sans uppercase tracking-wider block"
                >
                  {link.label} {link.openInNewTab && "↗"}
                </Link>
              ))}
            </nav>
          </div>
        ))}

        {/* Quick newsletter subscription (high-conversion) */}
        <div className="md:col-span-4 flex flex-col gap-4">
          <h4 className="font-serif text-xs uppercase tracking-widest text-[var(--gold)] font-bold">
            {t("footer.newsletterHeading", "VIP Circle Newsletter")}
          </h4>
          <p className="text-[11px] text-[var(--muted)] leading-relaxed font-sans font-light">
            {t(
              "footer.newsletterText",
              "Subscribe to receive private invitations to exclusive drops and curated editorial collections."
            )}
          </p>

          <form
            onSubmit={handleSubscribe}
            className="flex border-b border-[var(--border)] pb-2 mt-2 focus-within:border-[var(--gold)] transition-colors"
          >
            <label htmlFor="footer-newsletter-input" className="sr-only">
              {t("footer.emailSrLabel", "Your email address")}
            </label>
            <input
              id="footer-newsletter-input"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              disabled={isSubmitting}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("footer.emailPlaceholder", "YOUR EMAIL...")}
              className="bg-transparent border-none text-[11px] placeholder-[var(--muted)]/60 text-[var(--text)] focus:outline-none w-full uppercase tracking-wider font-sans font-light disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="text-[11px] uppercase tracking-widest text-[var(--gold)] font-bold hover:text-[var(--text)] transition-colors ml-2 cursor-pointer active:scale-95 disabled:opacity-50 flex items-center gap-1.5 shrink-0"
            >
              {isSubmitting ? (
                <span className="w-3.5 h-3.5 border-2 border-[var(--gold)] border-t-transparent rounded-full animate-spin" />
              ) : (
                t("footer.joinCta", "Join")
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Secure payment methods with official vector badges (only when configured) */}
      {paymentList.length > 0 && (
      <div className="max-w-7xl mx-auto border-t border-[var(--border)]/30 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-[10px] sm:text-xs uppercase font-bold text-[var(--muted)] tracking-wider">
          <Lock size={14} className="text-green-500 shrink-0" />
          <span>{t("footer.sslText", "256-Bit SSL Encrypted Payment Gateways")}</span>
        </div>

        {/* WCAG 2.1 AAA semantic list markup */}
        <div
          role="list"
          aria-label={t("footer.paymentAria", "Supported Secure Payment Methods")}
          className="flex items-center gap-2.5 flex-wrap justify-center"
        >
          {paymentList.map((p: PaymentBadgeItem, idx: number) => (
            <div
              key={idx}
              role="listitem"
              onClick={triggerHaptic}
              className="px-3 py-1.5 sm:px-3.5 sm:py-2 bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--gold)]/60 rounded-xl text-[10px] sm:text-xs font-mono font-black uppercase tracking-wider text-[var(--text)] shadow-sm flex items-center justify-center gap-1.5 transition-all duration-300 select-none cursor-default min-h-[32px] sm:min-h-[36px]"
              title={t("footer.secureGatewayTitle", "Secure {name} Gateway").replace("{name}", p.name)}
            >
              {renderPaymentLogo(
                p,
                Boolean(brokenPaymentLogos[idx]),
                () => setBrokenPaymentLogos((prev) => ({ ...prev, [idx]: true }))
              )}
            </div>
          ))}
        </div>
      </div>
      )}

      {/* Bottom copyright and legal policy bar (WCAG AAA semantic architecture) */}
      <div className="max-w-7xl mx-auto border-t border-[var(--border)]/20 mt-6 pt-6 flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] text-[var(--muted)] uppercase tracking-widest font-sans font-light">
        <span className="text-center md:text-left leading-relaxed" suppressHydrationWarning>
          © {new Date().getFullYear()} <strong className="font-semibold text-[var(--text)]">{brandName}</strong>. {copyrightText}
        </span>

        {/* Semantic navigation landmark with focus rings */}
        <nav
          aria-label={t("footer.legalNavAria", "Legal and policy compliance links")}
          className="flex flex-wrap justify-center md:justify-end gap-3 sm:gap-5 md:gap-6 items-center"
        >
          <Link
            href="/privacy"
            onClick={triggerHaptic}
            className="hover:text-[var(--gold)] transition-colors py-1 px-1.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--gold)] rounded-md"
          >
            {t("footer.legalPrivacy", "Privacy Policy")}
          </Link>
          <Link
            href="/terms"
            onClick={triggerHaptic}
            className="hover:text-[var(--gold)] transition-colors py-1 px-1.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--gold)] rounded-md"
          >
            {t("footer.legalTerms", "Terms of Service")}
          </Link>
          <Link
            href="/refund"
            onClick={triggerHaptic}
            className="hover:text-[var(--gold)] transition-colors py-1 px-1.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--gold)] rounded-md"
          >
            {t("footer.legalRefund", "Refund & Return Policy")}
          </Link>
        </nav>
      </div>
    </footer>
  );
};

export default Footer;
