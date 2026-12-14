"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";

import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";

import type {
  TrustBadgeItem
} from "@/types/ecommerce";
import type {
  AdminFooterColumn
} from "@/types/admin";
import { normalizeFooterNavColumns, isSafeFooterHref } from "@/lib/footer-nav";
import { isValidHttpUrl } from "@/lib/settings-validation";
import { normalizeTrustBadges } from "@/lib/trust-badges";
import type { FooterTranslationDraft } from "@/components/admin/FooterTranslationsPanel";

// Shape of the JSON blob persisted in `storeSettings.statsConfig`. Reused by
// the settings form and the wallet/flash-sale/deal-of-the-day tabs.
interface StatsConfigState {
  enabled?: boolean;
  showBanners?: boolean;
  cashbackPercent?: number;
  welcomeBonus?: number;
  title?: string;
  badgeText?: string;
  endDate?: string | null;
  dealBadge?: string;
  dealEndDate?: string | null;
  trendingTitle?: string;
  trendingBadge?: string;
}

export function useAdminStoreConfig({ active }: { active: boolean }) {

  const { storeSettings } = useProducts();
  const { showToast } = useFeedback();

  // ----- Trust badges & footer -----
  const [adminTrustBadges, setAdminTrustBadges] = useState<TrustBadgeItem[]>([
    { id: "secure", iconName: "Lock", label: "Secure SSL Checkout", description: "256-bit encryption guaranteed" },
    { id: "shipping", iconName: "Truck", label: "Worldwide Delivery", description: "Complimentary insured shipping" },
    { id: "returns", iconName: "RotateCcw", label: "Complimentary Returns", description: "Easy 14-day return directory" },
  ]);

  const handleSaveTrustBadges = async (e: React.FormEvent) => {
    e.preventDefault();

    const missingTitleIdx = adminTrustBadges.findIndex((badge) => !(badge.label || "").trim());
    if (missingTitleIdx !== -1) {
      showToast(`Badge #${missingTitleIdx + 1} needs a title before saving.`, "error");
      return;
    }

    const invalidLogoIdx = adminTrustBadges.findIndex((badge) => {
      const url = (badge.customLogoUrl || "").trim();
      return url.length > 0 && !isValidHttpUrl(url);
    });
    if (invalidLogoIdx !== -1) {
      showToast(`Badge #${invalidLogoIdx + 1} has an invalid logo URL. Use a full http(s):// URL.`, "error");
      return;
    }

    setIsSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trustBadgesConfig: JSON.stringify(adminTrustBadges),
        }),
      });

      if (res.ok) {
        showToast("Trust Badges updated live in database!", "success");
      } else {
        const body = await res.json().catch(() => null);
        showToast(typeof body?.error === "string" ? body.error : "Failed to save Trust Badges. Please retry.", "error");
      }
    } catch {
      showToast("Connection error while saving Trust Badges.", "error");
    } finally {
      setIsSavingSettings(false);
    }
  };

  const [footerBrandDesc, setFooterBrandDesc] = useState("");
  const [footerCopyrightText, setFooterCopyrightText] = useState("");

  // Footer translations: per-language partial overrides for the brand bio,
  // copyright tagline and nav column titles/labels. Drafts only carry fields
  // the admin actually touched; saved through the footerConfig model, whose
  // server-side write merges per field so other settings sections' overrides
  // are never wiped.
  const [footerTranslationsOpen, setFooterTranslationsOpen] = useState(false);
  const [footerTranslationsActiveLang, setFooterTranslationsActiveLang] = useState("bn");
  const [footerTranslationDrafts, setFooterTranslationDrafts] = useState<Record<string, FooterTranslationDraft>>({});
  const [footerTranslationsEdited, setFooterTranslationsEdited] = useState<Record<string, boolean>>({});

  const updateFooterTranslationField = (lang: string, field: "footerBrandDesc" | "footerCopyrightText", value: string) => {
    setFooterTranslationDrafts((prev) => ({
      ...prev,
      [lang]: { ...prev[lang], [field]: value },
    }));
    setFooterTranslationsEdited((prev) => ({ ...prev, [lang]: true }));
  };

  const updateFooterTranslationNav = (lang: string, value: string) => {
    setFooterTranslationDrafts((prev) => ({
      ...prev,
      [lang]: { ...prev[lang], footerNavConfig: value },
    }));
    setFooterTranslationsEdited((prev) => ({ ...prev, [lang]: true }));
  };
  const [footerNavColumns, setFooterNavColumns] = useState<AdminFooterColumn[]>([
    {
      title: "Explore",
      links: [
        { label: "Our Story", href: "/about" },
        { label: "Shop Collection", href: "/shop" },
        { label: "Maison Journal", href: "/blog" },
        { label: "My Member Account", href: "/account" },
      ]
    },
    {
      title: "Services",
      links: [
        { label: "Contact Support", href: "/contact" },
        { label: "FAQs & Support", href: "/faq" },
        { label: "Refund & Return Policy", href: "/refund" },
      ]
    }
  ]);

  // Mirror footer settings from the global store into local form state
  // whenever settings change (e.g. after a save reload).
  useEffect(() => {
    if (storeSettings) {
      if (storeSettings.footerBrandDesc) setFooterBrandDesc(storeSettings.footerBrandDesc);
      if (storeSettings.footerCopyrightText) setFooterCopyrightText(storeSettings.footerCopyrightText);
      
      if (storeSettings.footerNavConfig) {
        try {
          const parsed = typeof storeSettings.footerNavConfig === "string"
            ? JSON.parse(storeSettings.footerNavConfig)
            : storeSettings.footerNavConfig;
          if (Array.isArray(parsed)) {
            setFooterNavColumns(normalizeFooterNavColumns(parsed));
          }
        } catch (e) {
          console.warn("[AdminDashboard] Failed to parse footerNavConfig:", e);
        }
      }
    }
  }, [storeSettings]);

  // Seed the translation drafts with stored overrides so the inline panel
  // opens pre-filled. Each language is seeded once — already-seeded drafts
  // and languages the admin is actively editing are never clobbered, even
  // when the shared settings row refreshes with stale translations.
  useEffect(() => {
    const rawTranslations = (storeSettings as { translations?: unknown } | null)?.translations;
    if (!rawTranslations) return;
    try {
      const stored = typeof rawTranslations === "string" ? JSON.parse(rawTranslations) : rawTranslations;
      if (!stored || typeof stored !== "object") return;
      setFooterTranslationDrafts((prev) => {
        const next = { ...prev };
        Object.entries(stored as Record<string, unknown>).forEach(([lang, entry]) => {
          if (footerTranslationsEdited[lang] || next[lang]) return;
          if (!entry || typeof entry !== "object") return;
          const e = entry as Record<string, unknown>;
          const seeded: FooterTranslationDraft = {};
          if (typeof e.footerBrandDesc === "string") seeded.footerBrandDesc = e.footerBrandDesc;
          if (typeof e.footerCopyrightText === "string") seeded.footerCopyrightText = e.footerCopyrightText;
          if (typeof e.footerNavConfig === "string") seeded.footerNavConfig = e.footerNavConfig;
          next[lang] = seeded;
        });
        return next;
      });
    } catch {
      // Malformed stored translations — the panel just starts empty.
    }
  }, [storeSettings, footerTranslationsEdited]);

  const handleSaveFooterConfig = async (e?: React.FormEvent) => {
    if (e?.preventDefault) e.preventDefault();

    const normalized = normalizeFooterNavColumns(footerNavColumns);
    const malformed = footerNavColumns.some((col) =>
      !col.title.trim() ||
      (col.links || []).some((link) => !link.label.trim() || !link.href.trim())
    );
    if (malformed) {
      showToast("Every column title, link label, and link route must be filled in.", "error");
      setIsSavingSettings(false);
      return;
    }
    const unsafeHref = footerNavColumns.some((col) =>
      (col.links || []).some((link) => !isSafeFooterHref(link.href))
    );
    if (unsafeHref) {
      showToast("Link routes must start with /, #, http(s)://, mailto: or tel:.", "error");
      setIsSavingSettings(false);
      return;
    }

    setIsSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          footerBrandDesc,
          footerCopyrightText,
          footerNavConfig: JSON.stringify(normalized),
        }),
      });

      if (res.ok) {
        // Re-sync from the API response so any server-side normalisation
        // of the nav columns is reflected in the form.
        const updated = await res.json();
        if (updated.footerNavConfig) {
          try {
            const parsed = typeof updated.footerNavConfig === "string"
              ? JSON.parse(updated.footerNavConfig)
              : updated.footerNavConfig;
            if (Array.isArray(parsed)) {
              setFooterNavColumns(normalizeFooterNavColumns(parsed));
            }
          } catch {}
        }
        // Persist every language the admin actually edited through the
        // footerConfig model. The endpoint merges per field, so untouched
        // sections keep their overrides. A failed language write never rolls
        // the config save back.
        const editedLangs = Object.keys(footerTranslationDrafts).filter((lang) => footerTranslationsEdited[lang]);
        if (editedLangs.length === 0) {
          showToast("Footer configuration updated live in database!", "success");
        } else {
          let translationFailures = 0;
          for (const lang of editedLangs) {
            const values = footerTranslationDrafts[lang];
            try {
              const tRes = await fetch("/api/admin/translations", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ model: "footerConfig", id: "store-config-default", language: lang, values }),
              });
              if (!tRes.ok) translationFailures += 1;
            } catch {
              translationFailures += 1;
            }
          }
          if (translationFailures === 0) {
            setFooterTranslationsEdited({});
            showToast(`Footer configuration updated with ${editedLangs.length} translation language(s).`, "success");
          } else {
            showToast(`Footer config saved, but ${translationFailures} translation language(s) failed. Re-open translations and save again.`, "error");
          }
        }
      } else {
        showToast("Failed to save footer configuration.", "error");
      }
    } catch {
      showToast("Connection error with settings node.", "error");
    } finally {
      setIsSavingSettings(false);
    }
  };

  // ----- Store settings -----
  // Individual fields are kept as separate useState values (rather than one
  // object) to match the prop shape of SettingsTab and friends.
  const [storeName, setStoreName] = useState("Maison");
  const [storeLogoUrl, setStoreLogoUrl] = useState("");
  const [storeLogoDarkUrl, setStoreLogoDarkUrl] = useState("");
  const [isUploadingDarkLogo, setIsUploadingDarkLogo] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [pwaIconUrl, setPwaIconUrl] = useState("");
  const [isUploadingPwaIcon, setIsUploadingPwaIcon] = useState(false);
  const [supportEmail, setSupportEmail] = useState("hello@maison.com");
  const [contactPhone, setContactPhone] = useState("+1 (555) 019-2834");
  const [whatsappNumber, setWhatsappNumber] = useState("+880 1700-000000");
  const [storeAddress, setStoreAddress] = useState("123 Luxury Ave, New York, NY 10001");
  const [currencySymbol, setCurrencySymbol] = useState("$");
  const [facebookUrl, setFacebookUrl] = useState("https://facebook.com");
  const [instagramUrl, setInstagramUrl] = useState("https://instagram.com");
  const [twitterUrl, setTwitterUrl] = useState("https://twitter.com");
  const [bankName, setBankName] = useState("");
  const [bankAccName, setBankAccName] = useState("");
  const [bankAccNumber, setBankAccNumber] = useState("");
  const [bankRoutingSwift, setBankRoutingSwift] = useState("");
  const [bankInstructions, setBankInstructions] = useState("");

  const [craftsmanshipVideoSrc, setCraftsmanshipVideoSrc] = useState("");
  const [craftsmanshipPosterSrc, setCraftsmanshipPosterSrc] = useState("");
  const [craftsmanshipTitle, setCraftsmanshipTitle] = useState("");
  const [craftsmanshipSubtitle, setCraftsmanshipSubtitle] = useState("");
  const [craftsmanshipCtaText, setCraftsmanshipCtaText] = useState("");
  const [craftsmanshipCtaLink, setCraftsmanshipCtaLink] = useState("");

  // Last-known-persisted craftsmanship values; compared against live state
  // to drive the tab's "Unsaved Changes" badge.
  const savedCraftsmanshipSnapshotRef = useRef("");

  const [newsletterTitle, setNewsletterTitle] = useState("");
  const [newsletterSubtitle, setNewsletterSubtitle] = useState("");
  const [newsletterDesc, setNewsletterDesc] = useState("");
  const [newsletterCtaText, setNewsletterCtaText] = useState("");
  const [newsletterCouponCode, setNewsletterCouponCode] = useState("WELCOME10");

  const [flashTitle, setFlashTitle] = useState("Flash Sale");
  const [flashBadge, setFlashBadge] = useState("Limited Private Selection");
  const [flashEndDate, setFlashEndDate] = useState("");
  const [useCustomTimer, setUseCustomTimer] = useState(false);

  const [dealBadge, setDealBadge] = useState("Deal of the Day");
  const [dealEndDate, setDealEndDate] = useState("");
  const [useDealCustomTimer, setUseDealCustomTimer] = useState(false);
  const [trendingTitle, setTrendingTitle] = useState("Trending Now");
  const [trendingBadge, setTrendingBadge] = useState("Store Favorites");
  const [socialLinksConfig, setSocialLinksConfig] = useState("");
  const [paymentBadgesConfig, setPaymentBadgesConfig] = useState("");
  const [categoryCustomConfig, setCategoryCustomConfig] = useState("");

  const [pbTier1, setPbTier1] = useState<number>(150);
  const [pbTier2, setPbTier2] = useState<number>(300);
  const [pbTier2Discount, setPbTier2Discount] = useState<number>(10);
  const [pbTier3, setPbTier3] = useState<number>(500);
  const [pbGiftProductId, setPbGiftProductId] = useState<string>("");

  const [walletEnabled, setWalletEnabled] = useState(true);
  const [showWalletBanners, setShowWalletBanners] = useState(true);
  const [cashbackPercent, setCashbackPercent] = useState<number>(5);
  const [welcomeBonusAmount, setWelcomeBonusAmount] = useState<number>(25);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Loads every settings field in one call. Each JSON column is defensively
  // parsed because older rows may contain malformed or missing values.
  const fetchStoreSettings = async () => {
    try {
      const res = await fetch("/api/admin/settings");
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || typeof data !== "object") {
        showToast(data?.error || "Failed to load the store settings.", "error");
        return;
      }
      setStoreName(data.storeName);
      setStoreLogoUrl(data.storeLogoUrl || "");
      setStoreLogoDarkUrl(data.storeLogoDarkUrl || "");
      setPwaIconUrl(data.pwaIconUrl || "");
      setSupportEmail(data.supportEmail);
      setContactPhone(data.contactPhone);
      setWhatsappNumber(data.whatsappNumber || "");
      setStoreAddress(data.storeAddress);
      setCurrencySymbol(data.currencySymbol);
      setFacebookUrl(data.facebookUrl);
      setInstagramUrl(data.instagramUrl);
      setTwitterUrl(data.twitterUrl);
      setBankName(data.bankName || "");
      setBankAccName(data.bankAccName || "");
      setBankAccNumber(data.bankAccNumber || "");
      setBankRoutingSwift(data.bankRoutingSwift || "");
      setBankInstructions(data.bankInstructions || "");

      const loadedCraftsmanship = {
        videoSrc: data.craftsmanshipVideoSrc || "",
        posterSrc: data.craftsmanshipPosterSrc || "",
        title: data.craftsmanshipTitle || "Craftsmanship & Heritage",
        subtitle: data.craftsmanshipSubtitle || "Every stitch tells a story...",
        ctaText: data.craftsmanshipCtaText || "Discover Our Artisanal Roots",
        ctaLink: data.craftsmanshipCtaLink || "/about",
      };
      setCraftsmanshipVideoSrc(loadedCraftsmanship.videoSrc);
      setCraftsmanshipPosterSrc(loadedCraftsmanship.posterSrc);
      setCraftsmanshipTitle(loadedCraftsmanship.title);
      setCraftsmanshipSubtitle(loadedCraftsmanship.subtitle);
      setCraftsmanshipCtaText(loadedCraftsmanship.ctaText);
      setCraftsmanshipCtaLink(loadedCraftsmanship.ctaLink);
      savedCraftsmanshipSnapshotRef.current = JSON.stringify([
        loadedCraftsmanship.videoSrc,
        loadedCraftsmanship.posterSrc,
        loadedCraftsmanship.title,
        loadedCraftsmanship.subtitle,
        loadedCraftsmanship.ctaText,
        loadedCraftsmanship.ctaLink,
      ]);
      setNewsletterTitle(data.newsletterTitle || "Unlock 10% Off Your First Order");
      setNewsletterSubtitle(data.newsletterSubtitle || "La Maison VIP Privilege");
      setNewsletterDesc(data.newsletterDesc || "Join our private circle...");
      setNewsletterCtaText(data.newsletterCtaText || "Claim Discount");
      setNewsletterCouponCode(data.newsletterCouponCode || "WELCOME10");

      if (data.cartProgressBarConfig) {
        try {
          const pb = typeof data.cartProgressBarConfig === "string"
            ? JSON.parse(data.cartProgressBarConfig)
            : data.cartProgressBarConfig;

          if (pb) {
            setPbTier1(Number(pb.tier1) || 150);
            setPbTier2(Number(pb.tier2) || 300);
            setPbTier2Discount(Number(pb.tier2Discount) || 10);
            setPbTier3(Number(pb.tier3) || 500);
            setPbGiftProductId(pb.giftProductId ? String(pb.giftProductId) : "");
          }
        } catch (e) {
          console.warn("[AdminDashboard] Error parsing cartProgressBarConfig:", e);
        }
      }
      
      if (data.footerBrandDesc) setFooterBrandDesc(data.footerBrandDesc);
      if (data.footerCopyrightText) setFooterCopyrightText(data.footerCopyrightText);
      if (data.footerNavConfig) {
        try {
          const parsed = typeof data.footerNavConfig === "string"
            ? JSON.parse(data.footerNavConfig)
            : data.footerNavConfig;
          if (Array.isArray(parsed)) {
            setFooterNavColumns(normalizeFooterNavColumns(parsed));
          }
        } catch (e) {
          console.warn("[AdminDashboard] Error parsing footerNavConfig from API:", e);
        }
      }

      if (data.trustBadgesConfig) {
        const normalized = normalizeTrustBadges(data.trustBadgesConfig);
        if (normalized.length > 0) {
          setAdminTrustBadges(normalized);
        }
      }

      if (data.statsConfig) {
        try {
          const parsed: StatsConfigState = typeof data.statsConfig === "string" ? JSON.parse(data.statsConfig) : data.statsConfig;
          setWalletEnabled(parsed.enabled !== false);
          setShowWalletBanners(parsed.showBanners !== false);
          setCashbackPercent(Number(parsed.cashbackPercent ?? 5));
          setWelcomeBonusAmount(Number(parsed.welcomeBonus ?? 25));
          if (parsed.title) setFlashTitle(parsed.title);
          if (parsed.badgeText) setFlashBadge(parsed.badgeText);
          if (parsed.endDate) {
            setFlashEndDate(parsed.endDate);
            setUseCustomTimer(true);
          } else {
            setFlashEndDate("");
            setUseCustomTimer(false);
          }
          if (parsed.dealBadge) setDealBadge(parsed.dealBadge);
          if (parsed.trendingTitle) setTrendingTitle(parsed.trendingTitle);
          if (parsed.trendingBadge) setTrendingBadge(parsed.trendingBadge);
          if (parsed.dealEndDate) {
            setDealEndDate(parsed.dealEndDate);
            setUseDealCustomTimer(true);
          } else {
            setDealEndDate("");
            setUseDealCustomTimer(false);
          }
        } catch {}
      }

      if (data.categoryCustomConfig) {
        setCategoryCustomConfig(typeof data.categoryCustomConfig === "string" ? data.categoryCustomConfig : JSON.stringify(data.categoryCustomConfig));
      }
      if (data.socialLinksConfig) setSocialLinksConfig(typeof data.socialLinksConfig === "string" ? data.socialLinksConfig : JSON.stringify(data.socialLinksConfig));
      if (data.paymentBadgesConfig) setPaymentBadgesConfig(typeof data.paymentBadgesConfig === "string" ? data.paymentBadgesConfig : JSON.stringify(data.paymentBadgesConfig));
    } catch {
      showToast("Network connection error while loading the store settings.", "error");
    }
  };

  // Settings are only fetched when a tab that actually consumes them is opened.
  useEffect(() => {
    if (active) {
      void fetchStoreSettings();
    }
  }, [active]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingLogo(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        setStoreLogoUrl(result.url);
        showToast("Brand logo uploaded successfully!", "success");
      }
    } catch {} finally {
      setIsUploadingLogo(false);
    }
  };

  const handleDarkLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingDarkLogo(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        setStoreLogoDarkUrl(result.url);
        showToast("Dark Mode logo uploaded successfully!", "success");
      }
    } catch {} finally {
      setIsUploadingDarkLogo(false);
    }
  };

  // PWA icons go into a dedicated folder so they can be picked up by the
  // manifest without disturbing the default uploads directory.
  const handlePwaIconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPwaIcon(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "pwa-icons");

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        setPwaIconUrl(result.url);
        showToast("PWA App Icon uploaded successfully!", "success");
      }
    } catch {} finally {
      setIsUploadingPwaIcon(false);
    }
  };

  // Persists the entire settings form in one PATCH. JSON columns are
  // stringified here so the API layer can store them untouched.
  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName,
          storeLogoUrl,
          storeLogoDarkUrl,
          pwaIconUrl,
          supportEmail,
          contactPhone,
          whatsappNumber,
          storeAddress,
          currencySymbol,
          facebookUrl,
          instagramUrl,
          twitterUrl,
          bankName,
          bankAccName,
          bankAccNumber,
          bankRoutingSwift,
          bankInstructions,
          newsletterTitle,
          newsletterSubtitle,
          newsletterDesc,
          newsletterCtaText,
          newsletterCouponCode,
          craftsmanshipVideoSrc,
          craftsmanshipPosterSrc,
          craftsmanshipTitle,
          craftsmanshipSubtitle,
          craftsmanshipCtaText,
          craftsmanshipCtaLink,
          cartProgressBarConfig: JSON.stringify({
            tier1: Number(pbTier1),
            tier2: Number(pbTier2),
            tier2Discount: Number(pbTier2Discount),
            tier3: Number(pbTier3),
            giftProductId: pbGiftProductId ? Number(pbGiftProductId) : null,
          }),
          statsConfig: JSON.stringify({
            enabled: walletEnabled,
            showBanners: showWalletBanners,
            cashbackPercent: Number(cashbackPercent),
            welcomeBonus: Number(welcomeBonusAmount),
            title: flashTitle,
            badgeText: flashBadge,
            endDate: useCustomTimer ? flashEndDate : null,
            dealBadge: dealBadge,
            dealEndDate: useDealCustomTimer ? dealEndDate : null,
            trendingTitle: trendingTitle,
            trendingBadge: trendingBadge,
          }),
          categoryCustomConfig,
          socialLinksConfig,
          paymentBadgesConfig,
        }),
      });

      const data = await res.json().catch(() => null);
      if (res.ok) {
        savedCraftsmanshipSnapshotRef.current = JSON.stringify([
          craftsmanshipVideoSrc,
          craftsmanshipPosterSrc,
          craftsmanshipTitle,
          craftsmanshipSubtitle,
          craftsmanshipCtaText,
          craftsmanshipCtaLink,
        ]);
        showToast("Settings updated successfully in database.", "success");
      } else {
        showToast(data?.error || data?.message || "Failed to save the store settings. Please try again.", "error");
      }
    } catch {
      showToast("Connection error with settings node.", "error");
    } finally {
      setIsSavingSettings(false);
    }
  };

  const isCraftsmanshipDirty =
    savedCraftsmanshipSnapshotRef.current !== "" &&
    savedCraftsmanshipSnapshotRef.current !==
      JSON.stringify([
        craftsmanshipVideoSrc,
        craftsmanshipPosterSrc,
        craftsmanshipTitle,
        craftsmanshipSubtitle,
        craftsmanshipCtaText,
        craftsmanshipCtaLink,
      ]);

  return {
    isCraftsmanshipDirty,
    adminTrustBadges,
    setAdminTrustBadges,
    footerBrandDesc,
    setFooterBrandDesc,
    footerCopyrightText,
    setFooterCopyrightText,
    footerNavColumns,
    setFooterNavColumns,
    footerTranslationsOpen,
    setFooterTranslationsOpen,
    footerTranslationsActiveLang,
    setFooterTranslationsActiveLang,
    footerTranslationDrafts,
    footerTranslationsEdited,
    updateFooterTranslationField,
    updateFooterTranslationNav,
    storeName,
    setStoreName,
    storeLogoUrl,
    setStoreLogoUrl,
    storeLogoDarkUrl,
    setStoreLogoDarkUrl,
    isUploadingDarkLogo,
    setIsUploadingDarkLogo,
    isUploadingLogo,
    setIsUploadingLogo,
    pwaIconUrl,
    setPwaIconUrl,
    isUploadingPwaIcon,
    setIsUploadingPwaIcon,
    supportEmail,
    setSupportEmail,
    contactPhone,
    setContactPhone,
    whatsappNumber,
    setWhatsappNumber,
    storeAddress,
    setStoreAddress,
    currencySymbol,
    setCurrencySymbol,
    facebookUrl,
    setFacebookUrl,
    instagramUrl,
    setInstagramUrl,
    twitterUrl,
    setTwitterUrl,
    bankName,
    setBankName,
    bankAccName,
    setBankAccName,
    bankAccNumber,
    setBankAccNumber,
    bankRoutingSwift,
    setBankRoutingSwift,
    bankInstructions,
    setBankInstructions,
    craftsmanshipVideoSrc,
    setCraftsmanshipVideoSrc,
    craftsmanshipPosterSrc,
    setCraftsmanshipPosterSrc,
    craftsmanshipTitle,
    setCraftsmanshipTitle,
    craftsmanshipSubtitle,
    setCraftsmanshipSubtitle,
    craftsmanshipCtaText,
    setCraftsmanshipCtaText,
    craftsmanshipCtaLink,
    setCraftsmanshipCtaLink,
    newsletterTitle,
    setNewsletterTitle,
    newsletterSubtitle,
    setNewsletterSubtitle,
    newsletterDesc,
    setNewsletterDesc,
    newsletterCtaText,
    setNewsletterCtaText,
    newsletterCouponCode,
    setNewsletterCouponCode,
    flashTitle,
    setFlashTitle,
    flashBadge,
    setFlashBadge,
    flashEndDate,
    setFlashEndDate,
    useCustomTimer,
    setUseCustomTimer,
    dealBadge,
    setDealBadge,
    dealEndDate,
    setDealEndDate,
    useDealCustomTimer,
    setUseDealCustomTimer,
    trendingTitle,
    setTrendingTitle,
    trendingBadge,
    setTrendingBadge,
    socialLinksConfig,
    setSocialLinksConfig,
    paymentBadgesConfig,
    setPaymentBadgesConfig,
    categoryCustomConfig,
    setCategoryCustomConfig,
    pbTier1,
    setPbTier1,
    pbTier2,
    setPbTier2,
    pbTier2Discount,
    setPbTier2Discount,
    pbTier3,
    setPbTier3,
    pbGiftProductId,
    setPbGiftProductId,
    walletEnabled,
    setWalletEnabled,
    showWalletBanners,
    setShowWalletBanners,
    cashbackPercent,
    setCashbackPercent,
    welcomeBonusAmount,
    setWelcomeBonusAmount,
    isSavingSettings,
    setIsSavingSettings,
    handleSaveTrustBadges,
    handleSaveFooterConfig,
    fetchStoreSettings,
    handleLogoUpload,
    handleDarkLogoUpload,
    handlePwaIconUpload,
    handleSaveStoreSettings,
    storeSettings,
    showToast,
  };
}
