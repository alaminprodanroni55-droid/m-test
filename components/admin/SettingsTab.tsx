// components/admin/SettingsTab.tsx
// Composition shell for the store settings configuration interface. It keeps
// only the accordion state, the parent-owned hydration effect (cart progress
// and campaign timers) and the master submit handler; every accordion block
// is rendered by a dedicated component under components/admin/settings/ and
// every section's state, hydration and payload slice live in a per-section
// hook under hooks/admin/settings/.

"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Layers, Globe } from "lucide-react";
import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import type { SettingsTabProps } from "@/types/admin";
import type { StoreSettings } from "@/types/ecommerce";
import BrandingSection from "./settings/Branding";
import EmailSection from "./settings/EmailSection";
import LanguageSection from "./settings/LanguageSection";
import CurrencySection from "./settings/Currency";
import WalletSection from "./settings/Wallet";
import CoShoppingSection from "./settings/CoShopping";
import BespokeSection from "./settings/Bespoke";
import PaymentGatewaysSection from "./settings/Gateways";
import GatewayTranslationsPanel from "./settings/GatewayTranslationsPanel";
import type { GatewayTranslationDraft, GatewayTranslationField } from "./settings/GatewayTranslationsPanel";
import PaymentKeysSection from "./settings/PaymentKeys";
import TelegramSection from "./settings/TelegramSection";
import GoogleAuthSection from "./settings/GoogleAuthSection";
import BankWireSection from "./settings/BankWire";
import CartMilestonesSection from "./settings/CartMilestones";
import DeliverySection from "./settings/Delivery";
import SocialToastSection from "./settings/SocialToast";
import CampaignTimersSection from "./settings/CampaignTimers";
import CampaignTranslationsPanel from "./settings/CampaignTranslationsPanel";
import type { CampaignTranslationDraft, CampaignTranslationField } from "./settings/CampaignTranslationsPanel";
import SocialLinksSection from "./settings/SocialLinks";
import PaymentBadgesSection from "./settings/PaymentBadges";
import CategoryOverridesSection from "./settings/CategoryOverrides";
import CategoryTranslationsPanel from "./settings/CategoryTranslationsPanel";
import type { CategoryTranslationEntry } from "./settings/CategoryTranslationsPanel";
import ContactInfoSection from "./settings/ContactInfo";
import { useEmailSettings } from "@/hooks/admin/settings/useEmailSettings";
import { usePaymentSettings } from "@/hooks/admin/settings/usePaymentSettings";
import { useTelegramSettings } from "@/hooks/admin/settings/useTelegramSettings";
import { useGoogleAuthSettings } from "@/hooks/admin/settings/useGoogleAuthSettings";
import { useSocialToastSettings } from "@/hooks/admin/settings/useSocialToastSettings";
import { useDeliverySettings } from "@/hooks/admin/settings/useDeliverySettings";
import { useBespokeSettings } from "@/hooks/admin/settings/useBespokeSettings";
import { useBankWireSettings } from "@/hooks/admin/settings/useBankWireSettings";
import { useWalletSettings } from "@/hooks/admin/settings/useWalletSettings";
import { useCoShoppingSettings } from "@/hooks/admin/settings/useCoShoppingSettings";
import { useLanguageSettings } from "@/hooks/admin/settings/useLanguageSettings";
import { useCurrencySettings } from "@/hooks/admin/settings/useCurrencySettings";
import { usePaymentMethodSettings } from "@/hooks/admin/settings/usePaymentMethodSettings";
import { useSettingsSave } from "@/hooks/admin/settings/useSettingsSave";
import { safeParseSettingsObject, validateGeneralSettings } from "@/lib/settings-validation";

export interface ExtendedSettingsTabProps extends SettingsTabProps {
  pwaIconUrl?: string;
  setPwaIconUrl?: (url: string) => void;
  isUploadingPwaIcon?: boolean;
  handlePwaIconUpload?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  flashTitle?: string;
  setFlashTitle?: (val: string) => void;
  flashBadge?: string;
  setFlashBadge?: (val: string) => void;
  flashEndDate?: string;
  setFlashEndDate?: (val: string) => void;
  useCustomTimer?: boolean;
  setUseCustomTimer?: (val: boolean) => void;
  categoryCustomConfig?: string;
  setCategoryCustomConfig?: (val: string) => void;
  dealBadge?: string;
  setDealBadge?: (val: string) => void;
  dealEndDate?: string;
  setDealEndDate?: (val: string) => void;
  useDealCustomTimer?: boolean;
  setUseDealCustomTimer?: (val: boolean) => void;
  trendingTitle?: string;
  setTrendingTitle?: (val: string) => void;
  trendingBadge?: string;
  setTrendingBadge?: (val: string) => void;
  socialLinksConfig?: string;
  setSocialLinksConfig?: (val: string) => void;
  paymentBadgesConfig?: string;
  setPaymentBadgesConfig?: (val: string) => void;
  storeSettings?: StoreSettings | null;
  whatsappNumber?: string;
  setWhatsappNumber?: (val: string) => void;
}

export default function SettingsTab({
  contactPhone = "",
  whatsappNumber = "",
  setWhatsappNumber = () => {},
  currencySymbol = "$",
  handleLogoUpload = () => {},
  handleDarkLogoUpload = () => {},
  isUploadingLogo = false,
  isUploadingDarkLogo = false,
  pwaIconUrl = "",
  setPwaIconUrl = () => {},
  isUploadingPwaIcon = false,
  handlePwaIconUpload = () => {},
  pbTier1 = 150,
  setPbTier1 = () => {},
  pbTier2 = 300,
  setPbTier2 = () => {},
  pbTier2Discount = 10,
  setPbTier2Discount = () => {},
  pbTier3 = 500,
  setPbTier3 = () => {},
  pbGiftProductId = "",
  setPbGiftProductId = () => {},
  setContactPhone = () => {},
  setCurrencySymbol = () => {},
  setStoreAddress = () => {},
  setStoreLogoUrl = () => {},
  setStoreLogoDarkUrl = () => {},
  setStoreName = () => {},
  setSupportEmail = () => {},
  storeAddress = "",
  storeLogoUrl = "",
  storeLogoDarkUrl = "",
  storeName = "",
  supportEmail = "",
  products = [],
  storeSettings: propStoreSettings,
  flashTitle = "",
  setFlashTitle = () => {},
  flashBadge = "",
  setFlashBadge = () => {},
  flashEndDate = "",
  setFlashEndDate = () => {},
  useCustomTimer = false,
  setUseCustomTimer = () => {},
  categoryCustomConfig = "",
  setCategoryCustomConfig = () => {},
  dealBadge = "",
  setDealBadge = () => {},
  dealEndDate = "",
  setDealEndDate = () => {},
  useDealCustomTimer = false,
  setUseDealCustomTimer = () => {},
  trendingTitle = "",
  setTrendingTitle = () => {},
  trendingBadge = "",
  setTrendingBadge = () => {},
  socialLinksConfig = "",
  setSocialLinksConfig = () => {},
  paymentBadgesConfig = "",
  setPaymentBadgesConfig = () => {},
}: ExtendedSettingsTabProps) {
  const { storeSettings: contextStoreSettings } = useProducts();
  const { showToast } = useFeedback();
  const storeSettings = propStoreSettings || contextStoreSettings;

  // Accordion state to control collapsible sections (collapsed by default)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleExpandAll = () => {
    const allKeys = [
      "brand", "email", "language", "currency", "loyalty", "pdp_features", "bespoke", "gateways", "gateway_keys", "telegram", "google_auth",
      "bank_wire", "cart_gamification", "delivery", "social_toast", 
      "campaigns", "social_links", "payment_badges", "category_overrides", "contact_info"
    ];
    const expanded: Record<string, boolean> = {};
    allKeys.forEach((k) => (expanded[k] = true));
    setOpenSections(expanded);
  };

  const handleCollapseAll = () => {
    setOpenSections({});
  };

  // Per-section state, hydration and payload slices
  const {
    emailConfig,
    setEmailConfig,
    testEmailAddress,
    setTestEmailAddress,
    isSendingTestEmail,
    setIsSendingTestEmail,
    emailPayload,
  } = useEmailSettings(storeSettings);

  const {
    paymentConfig,
    setPaymentConfig,
    isTestingStripe,
    setIsTestingStripe,
    stripeTestResult,
    setStripeTestResult,
    paymentPayload,
  } = usePaymentSettings(storeSettings);

  const {
    telegramConfig,
    setTelegramConfig,
    isTestingTelegram,
    setIsTestingTelegram,
    telegramTestResult,
    setTelegramTestResult,
    telegramPayload,
  } = useTelegramSettings(storeSettings);

  const {
    googleAuthConfig,
    setGoogleAuthConfig,
    isTestingGoogle,
    setIsTestingGoogle,
    googleTestResult,
    setGoogleTestResult,
    googleAuthPayload,
  } = useGoogleAuthSettings(storeSettings);

  const {
    enableSocialToast,
    setEnableSocialToast,
    socialToastMode,
    setSocialToastMode,
    socialToastInterval,
    setSocialToastInterval,
    socialToastNames,
    setSocialToastNames,
    socialToastCities,
    setSocialToastCities,
    socialToastPayload,
  } = useSocialToastSettings(storeSettings);

  const {
    deliveryCutoffHour,
    setDeliveryCutoffHour,
    deliveryStartDays,
    setDeliveryStartDays,
    deliveryEndDays,
    setDeliveryEndDays,
    deliveryPayload,
  } = useDeliverySettings(storeSettings);

  const {
    monogramFee,
    setMonogramFee,
    mtmPercent,
    setMtmPercent,
    bespokePayload,
  } = useBespokeSettings(storeSettings);

  const {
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
    bankWirePayload,
  } = useBankWireSettings(storeSettings);

  const {
    walletEnabled,
    setWalletEnabled,
    showWalletBanners,
    setShowWalletBanners,
    cashbackPercent,
    setCashbackPercent,
    welcomeBonusAmount,
    setWelcomeBonusAmount,
    walletPayload,
  } = useWalletSettings(storeSettings);

  const {
    coShoppingEnabled,
    setCoShoppingEnabled,
    coShoppingPayload,
  } = useCoShoppingSettings(storeSettings);

  const {
    enabledLanguages,
    setEnabledLanguages,
    defaultLanguage,
    setDefaultLanguage,
    customLanguages,
    addCustomLanguage,
    removeCustomLanguage,
    languagePayload,
  } = useLanguageSettings(storeSettings);

  const {
    currencyCode,
    setCurrencyCode,
    autoConvertRates,
    setAutoConvertRates,
    customCurrencies,
    addCustomCurrency,
    removeCustomCurrency,
    currencyPayload,
  } = useCurrencySettings(storeSettings);

  const {
    enableOnlinePayment,
    setEnableOnlinePayment,
    onlinePaymentTitle,
    setOnlinePaymentTitle,
    onlinePaymentMethodsText,
    setOnlinePaymentMethodsText,
    enableMfs,
    setEnableMfs,
    enableBankWire,
    setEnableBankWire,
    enableCod,
    setEnableCod,
    bnplEmiBanksText,
    setBnplEmiBanksText,
    paymentMethodPayload,
  } = usePaymentMethodSettings(storeSettings);

  // ---- Inline gateway translations (Stripe / Online Payment Gateway block).
  // State lives here because the accordion unmounts section children when
  // collapsed; drafts seed once from the shared settings row and never
  // clobber languages the admin is actively editing.
  const [gatewayTranslationsOpen, setGatewayTranslationsOpen] = useState(false);
  const [gatewayTranslationsActiveLang, setGatewayTranslationsActiveLang] = useState("bn");
  const [gatewayTranslationDrafts, setGatewayTranslationDrafts] = useState<Record<string, GatewayTranslationDraft>>({});
  const [gatewayTranslationsEdited, setGatewayTranslationsEdited] = useState<Record<string, boolean>>({});
  const [isSavingGatewayTranslations, setIsSavingGatewayTranslations] = useState(false);

  useEffect(() => {
    const rawTranslations = (storeSettings as { translations?: unknown } | null)?.translations;
    if (!rawTranslations) return;
    try {
      const stored = typeof rawTranslations === "string" ? JSON.parse(rawTranslations) : rawTranslations;
      if (!stored || typeof stored !== "object") return;
      setGatewayTranslationDrafts((prev) => {
        const next = { ...prev };
        Object.entries(stored as Record<string, unknown>).forEach(([lang, entry]) => {
          if (gatewayTranslationsEdited[lang] || next[lang]) return;
          if (!entry || typeof entry !== "object") return;
          const e = entry as Record<string, unknown>;
          const seeded: GatewayTranslationDraft = {};
          if (typeof e.onlinePaymentTitle === "string") seeded.onlinePaymentTitle = e.onlinePaymentTitle;
          if (typeof e.onlinePaymentMethodsText === "string") seeded.onlinePaymentMethodsText = e.onlinePaymentMethodsText;
          if (typeof e.bnplEmiBanks === "string") seeded.bnplEmiBanks = e.bnplEmiBanks;
          next[lang] = seeded;
        });
        return next;
      });
    } catch {
      // Malformed stored translations — the panel just starts empty.
    }
  }, [storeSettings, gatewayTranslationsEdited]);

  const updateGatewayTranslationField = (lang: string, field: GatewayTranslationField, value: string) => {
    setGatewayTranslationDrafts((prev) => ({
      ...prev,
      [lang]: { ...(prev[lang] || {}), [field]: value },
    }));
    setGatewayTranslationsEdited((prev) => ({ ...prev, [lang]: true }));
  };

  // Saves the edited languages only; the API merges per field into the
  // shared settings translations column, so other sections' overrides for
  // the same language are never wiped.
  const handleSaveGatewayTranslations = async () => {
    const editedLangs = Object.keys(gatewayTranslationsEdited).filter((lang) => gatewayTranslationsEdited[lang]);
    if (editedLangs.length === 0) {
      showToast("No translation changes to save.", "info");
      return;
    }

    setIsSavingGatewayTranslations(true);
    try {
      const results = await Promise.all(
        editedLangs.map(async (language) => {
          const res = await fetch("/api/admin/translations", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              model: "gatewayConfig",
              id: "store-config-default",
              language,
              values: gatewayTranslationDrafts[language] || {},
            }),
          });
          const body = await res.json().catch(() => null);
          return { language, ok: res.ok, translations: body?.translations };
        })
      );

      const okResults = results.filter((r) => r.ok);
      if (okResults.length === 0) {
        showToast("Failed to save gateway translations.", "error");
        return;
      }

      const mergedTranslations = okResults.reduce<Record<string, unknown>>(
        (acc, r) => ({
          ...acc,
          ...((r.translations as Record<string, unknown> | null | undefined) || {}),
        }),
        {}
      );
      setGatewayTranslationDrafts((prev) => {
        const next = { ...prev };
        Object.entries(mergedTranslations as Record<string, Record<string, unknown>>).forEach(([lang, entry]) => {
          if (!next[lang]) return;
          const seeded: GatewayTranslationDraft = {};
          (Object.entries(entry) as [GatewayTranslationField, unknown][]).forEach(([field, val]) => {
            if (typeof val === "string") seeded[field] = val;
          });
          next[lang] = seeded;
        });
        return next;
      });
      setGatewayTranslationsEdited({});

      showToast(
        okResults.length === editedLangs.length
          ? "Gateway translations saved!"
          : "Some languages failed to save.",
        okResults.length === editedLangs.length ? "success" : "error"
      );
    } catch {
      showToast("Failed to save gateway translations.", "error");
    } finally {
      setIsSavingGatewayTranslations(false);
    }
  };

  const gatewayTranslationsSlot = (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => setGatewayTranslationsOpen(!gatewayTranslationsOpen)}
        className={`w-full py-2.5 rounded-xl border text-[9px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all cursor-pointer ${
          gatewayTranslationsOpen
            ? "bg-[var(--gold)]/15 border-[var(--gold)] text-[var(--gold)]"
            : "bg-[var(--bg)] border-[var(--border)] text-[var(--muted)] hover:border-[var(--gold)] hover:text-[var(--gold)]"
        }`}
      >
        <Globe size={13} /> Content Translations
      </button>

      <GatewayTranslationsPanel
        open={gatewayTranslationsOpen}
        activeLang={gatewayTranslationsActiveLang}
        drafts={gatewayTranslationDrafts}
        edited={gatewayTranslationsEdited}
        isSaving={isSavingGatewayTranslations}
        onLangChange={setGatewayTranslationsActiveLang}
        onFieldChange={updateGatewayTranslationField}
        baseTitle={onlinePaymentTitle}
        baseChannels={onlinePaymentMethodsText}
        baseBanks={bnplEmiBanksText}
        onClose={() => setGatewayTranslationsOpen(false)}
      />

      {gatewayTranslationsOpen && (
        <button
          type="button"
          onClick={handleSaveGatewayTranslations}
          disabled={isSavingGatewayTranslations}
          className="w-full py-2.5 bg-[var(--gold)] text-black text-[9px] font-bold uppercase tracking-widest rounded-xl hover:bg-white transition-colors cursor-pointer disabled:opacity-50"
        >
          {isSavingGatewayTranslations ? "Saving Translations..." : "Save Gateway Translations"}
        </button>
      )}
    </div>
  );

  // ---- Inline campaign translations (Flash Sale & Deal of the Day block).
  // Same lifecycle as the gateway panel: state lives here because the
  // accordion unmounts collapsed children; drafts seed once from the shared
  // settings row and never clobber languages being actively edited.
  const [campaignTranslationsOpen, setCampaignTranslationsOpen] = useState(false);
  const [campaignTranslationsActiveLang, setCampaignTranslationsActiveLang] = useState("bn");
  const [campaignTranslationDrafts, setCampaignTranslationDrafts] = useState<Record<string, CampaignTranslationDraft>>({});
  const [campaignTranslationsEdited, setCampaignTranslationsEdited] = useState<Record<string, boolean>>({});
  const [isSavingCampaignTranslations, setIsSavingCampaignTranslations] = useState(false);

  useEffect(() => {
    const rawTranslations = (storeSettings as { translations?: unknown } | null)?.translations;
    if (!rawTranslations) return;
    try {
      const stored = typeof rawTranslations === "string" ? JSON.parse(rawTranslations) : rawTranslations;
      if (!stored || typeof stored !== "object") return;
      setCampaignTranslationDrafts((prev) => {
        const next = { ...prev };
        Object.entries(stored as Record<string, unknown>).forEach(([lang, entry]) => {
          if (campaignTranslationsEdited[lang] || next[lang]) return;
          if (!entry || typeof entry !== "object") return;
          const e = entry as Record<string, unknown>;
          const seeded: CampaignTranslationDraft = {};
          if (typeof e.flashTitle === "string") seeded.flashTitle = e.flashTitle;
          if (typeof e.flashBadge === "string") seeded.flashBadge = e.flashBadge;
          if (typeof e.dealBadge === "string") seeded.dealBadge = e.dealBadge;
          next[lang] = seeded;
        });
        return next;
      });
    } catch {
      // Malformed stored translations — the panel just starts empty.
    }
  }, [storeSettings, campaignTranslationsEdited]);

  const updateCampaignTranslationField = (lang: string, field: CampaignTranslationField, value: string) => {
    setCampaignTranslationDrafts((prev) => ({
      ...prev,
      [lang]: { ...(prev[lang] || {}), [field]: value },
    }));
    setCampaignTranslationsEdited((prev) => ({ ...prev, [lang]: true }));
  };

  // Saves the edited languages only; the API merges per field into the
  // shared settings translations column, so other sections' overrides for
  // the same language are never wiped.
  const handleSaveCampaignTranslations = async () => {
    const editedLangs = Object.keys(campaignTranslationsEdited).filter((lang) => campaignTranslationsEdited[lang]);
    if (editedLangs.length === 0) {
      showToast("No translation changes to save.", "info");
      return;
    }

    setIsSavingCampaignTranslations(true);
    try {
      const results = await Promise.all(
        editedLangs.map(async (language) => {
          const res = await fetch("/api/admin/translations", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              model: "campaignConfig",
              id: "store-config-default",
              language,
              values: campaignTranslationDrafts[language] || {},
            }),
          });
          const body = await res.json().catch(() => null);
          return { language, ok: res.ok, translations: body?.translations };
        })
      );

      const okResults = results.filter((r) => r.ok);
      if (okResults.length === 0) {
        showToast("Failed to save campaign translations.", "error");
        return;
      }

      const mergedTranslations = okResults.reduce<Record<string, unknown>>(
        (acc, r) => ({
          ...acc,
          ...((r.translations as Record<string, unknown> | null | undefined) || {}),
        }),
        {}
      );
      setCampaignTranslationDrafts((prev) => {
        const next = { ...prev };
        Object.entries(mergedTranslations as Record<string, Record<string, unknown>>).forEach(([lang, entry]) => {
          if (!next[lang]) return;
          const seeded: CampaignTranslationDraft = {};
          (Object.entries(entry) as [CampaignTranslationField, unknown][]).forEach(([field, val]) => {
            if (typeof val === "string") seeded[field] = val;
          });
          next[lang] = seeded;
        });
        return next;
      });
      setCampaignTranslationsEdited({});

      showToast(
        okResults.length === editedLangs.length
          ? "Campaign translations saved!"
          : "Some languages failed to save.",
        okResults.length === editedLangs.length ? "success" : "error"
      );
    } catch {
      showToast("Failed to save campaign translations.", "error");
    } finally {
      setIsSavingCampaignTranslations(false);
    }
  };

  const campaignTranslationsSlot = (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => setCampaignTranslationsOpen(!campaignTranslationsOpen)}
        className={`w-full py-2.5 rounded-xl border text-[9px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all cursor-pointer ${
          campaignTranslationsOpen
            ? "bg-[var(--gold)]/15 border-[var(--gold)] text-[var(--gold)]"
            : "bg-[var(--bg)] border-[var(--border)] text-[var(--muted)] hover:border-[var(--gold)] hover:text-[var(--gold)]"
        }`}
      >
        <Globe size={13} /> Content Translations
      </button>

      <CampaignTranslationsPanel
        open={campaignTranslationsOpen}
        activeLang={campaignTranslationsActiveLang}
        drafts={campaignTranslationDrafts}
        edited={campaignTranslationsEdited}
        isSaving={isSavingCampaignTranslations}
        onLangChange={setCampaignTranslationsActiveLang}
        onFieldChange={updateCampaignTranslationField}
        baseFlashTitle={flashTitle}
        baseFlashBadge={flashBadge}
        baseDealBadge={dealBadge}
        onClose={() => setCampaignTranslationsOpen(false)}
      />

      {campaignTranslationsOpen && (
        <button
          type="button"
          onClick={handleSaveCampaignTranslations}
          disabled={isSavingCampaignTranslations}
          className="w-full py-2.5 bg-[var(--gold)] text-black text-[9px] font-bold uppercase tracking-widest rounded-xl hover:bg-white transition-colors cursor-pointer disabled:opacity-50"
        >
          {isSavingCampaignTranslations ? "Saving Translations..." : "Save Campaign Translations"}
        </button>
      )}
    </div>
  );

  // ---- Inline category title translations (Category Showcase block).
  // Same lifecycle as the gateway/campaign panels: state lives here because
  // the accordion unmounts collapsed children; per-language drafts hold one
  // translated display title per category key (lowercase).
  const [categoryTranslationsOpen, setCategoryTranslationsOpen] = useState(false);
  const [categoryTranslationsActiveLang, setCategoryTranslationsActiveLang] = useState("bn");
  const [categoryTranslationDrafts, setCategoryTranslationDrafts] = useState<Record<string, Record<string, string>>>({});
  const [categoryTranslationsEdited, setCategoryTranslationsEdited] = useState<Record<string, boolean>>({});
  const [isSavingCategoryTranslations, setIsSavingCategoryTranslations] = useState(false);

  // Every category key the showcase can render: mains ("Jewelry") and
  // sub-categories ("Jewelry / Rings"), derived from the product catalog.
  const categoryTranslationEntries = useMemo<CategoryTranslationEntry[]>(() => {
    const entries = new Map<string, CategoryTranslationEntry>();
    products.forEach((p) => {
      const rawCat = (p.category || "General").trim();
      const parts = rawCat.split(/[\/➔]/).map((s) => s.trim()).filter(Boolean);
      if (parts[0]) {
        const key = parts[0].toLowerCase();
        if (!entries.has(key)) entries.set(key, { name: parts[0], baseTitle: "" });
      }
      if (parts.length > 1) {
        const full = `${parts[0]} / ${parts[1]}`;
        const key = full.toLowerCase();
        if (!entries.has(key)) entries.set(key, { name: full, baseTitle: "" });
      }
    });

    const activeConfigStr = categoryCustomConfig || storeSettings?.categoryCustomConfig;
    if (activeConfigStr) {
      try {
        const parsed = typeof activeConfigStr === "string" ? JSON.parse(activeConfigStr) : activeConfigStr;
        if (Array.isArray(parsed)) {
          parsed.forEach((item: { categoryName?: unknown; customTitle?: unknown }) => {
            if (typeof item.categoryName !== "string" || typeof item.customTitle !== "string") return;
            const key = item.categoryName.trim().toLowerCase();
            const existing = entries.get(key);
            if (existing && item.customTitle.trim()) existing.baseTitle = item.customTitle.trim();
          });
        }
      } catch {
        // Malformed config — placeholders fall back to the raw names.
      }
    }
    return Array.from(entries.values());
  }, [products, categoryCustomConfig, storeSettings]);

  useEffect(() => {
    const rawTranslations = (storeSettings as { translations?: unknown } | null)?.translations;
    if (!rawTranslations) return;
    try {
      const stored = typeof rawTranslations === "string" ? JSON.parse(rawTranslations) : rawTranslations;
      if (!stored || typeof stored !== "object") return;
      setCategoryTranslationDrafts((prev) => {
        const next = { ...prev };
        Object.entries(stored as Record<string, unknown>).forEach(([lang, entry]) => {
          if (categoryTranslationsEdited[lang] || next[lang]) return;
          if (!entry || typeof entry !== "object") return;
          const rawConfig = (entry as Record<string, unknown>).categoryCustomConfig;
          if (typeof rawConfig !== "string" || !rawConfig.trim()) return;
          try {
            const parsed = JSON.parse(rawConfig);
            if (!Array.isArray(parsed)) return;
            const titles: Record<string, string> = {};
            parsed.forEach((item: { categoryName?: unknown; customTitle?: unknown }) => {
              if (typeof item.categoryName === "string" && typeof item.customTitle === "string" && item.customTitle.trim()) {
                titles[item.categoryName.trim().toLowerCase()] = item.customTitle.trim();
              }
            });
            next[lang] = titles;
          } catch {
            // Malformed stored config — the language just starts empty.
          }
        });
        return next;
      });
    } catch {
      // Malformed stored translations — the panel just starts empty.
    }
  }, [storeSettings, categoryTranslationsEdited]);

  const updateCategoryTranslationField = (lang: string, categoryName: string, value: string) => {
    setCategoryTranslationDrafts((prev) => ({
      ...prev,
      [lang]: { ...(prev[lang] || {}), [categoryName.toLowerCase()]: value },
    }));
    setCategoryTranslationsEdited((prev) => ({ ...prev, [lang]: true }));
  };

  // Saves the edited languages only; the config is persisted as a JSON list
  // of { categoryName, customTitle } through the categoryConfig model, which
  // merges per field into the shared settings translations column.
  const handleSaveCategoryTranslations = async () => {
    const editedLangs = Object.keys(categoryTranslationsEdited).filter((lang) => categoryTranslationsEdited[lang]);
    if (editedLangs.length === 0) {
      showToast("No translation changes to save.", "info");
      return;
    }

    setIsSavingCategoryTranslations(true);
    try {
      const results = await Promise.all(
        editedLangs.map(async (language) => {
          const titles = categoryTranslationDrafts[language] || {};
          const entries = Object.entries(titles)
            .filter(([, title]) => title.trim())
            .map(([key, title]) => ({ categoryName: key, customTitle: title.trim() }));
          const res = await fetch("/api/admin/translations", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              model: "categoryConfig",
              id: "store-config-default",
              language,
              values: { categoryCustomConfig: JSON.stringify(entries) },
            }),
          });
          const body = await res.json().catch(() => null);
          return { language, ok: res.ok, translations: body?.translations };
        })
      );

      const okResults = results.filter((r) => r.ok);
      if (okResults.length === 0) {
        showToast("Failed to save category translations.", "error");
        return;
      }

      setCategoryTranslationDrafts((prev) => {
        const next = { ...prev };
        okResults.forEach((r) => {
          const entry = (r.translations as Record<string, unknown> | null | undefined)?.categoryCustomConfig;
          if (typeof entry !== "string" || !entry.trim()) return;
          try {
            const parsed = JSON.parse(entry);
            if (!Array.isArray(parsed)) return;
            const titles: Record<string, string> = {};
            parsed.forEach((item: { categoryName?: unknown; customTitle?: unknown }) => {
              if (typeof item.categoryName === "string" && typeof item.customTitle === "string" && item.customTitle.trim()) {
                titles[item.categoryName.trim().toLowerCase()] = item.customTitle.trim();
              }
            });
            next[r.language] = titles;
          } catch {}
        });
        return next;
      });
      setCategoryTranslationsEdited({});

      showToast(
        okResults.length === editedLangs.length
          ? "Category translations saved!"
          : "Some languages failed to save.",
        okResults.length === editedLangs.length ? "success" : "error"
      );
    } catch {
      showToast("Failed to save category translations.", "error");
    } finally {
      setIsSavingCategoryTranslations(false);
    }
  };

  const categoryTranslationsSlot = (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => setCategoryTranslationsOpen(!categoryTranslationsOpen)}
        className={`w-full py-2.5 rounded-xl border text-[9px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all cursor-pointer ${
          categoryTranslationsOpen
            ? "bg-[var(--gold)]/15 border-[var(--gold)] text-[var(--gold)]"
            : "bg-[var(--bg)] border-[var(--border)] text-[var(--muted)] hover:border-[var(--gold)] hover:text-[var(--gold)]"
        }`}
      >
        <Globe size={13} /> Content Translations
      </button>

      <CategoryTranslationsPanel
        open={categoryTranslationsOpen}
        activeLang={categoryTranslationsActiveLang}
        drafts={categoryTranslationDrafts}
        edited={categoryTranslationsEdited}
        isSaving={isSavingCategoryTranslations}
        categories={categoryTranslationEntries}
        onLangChange={setCategoryTranslationsActiveLang}
        onFieldChange={updateCategoryTranslationField}
        onClose={() => setCategoryTranslationsOpen(false)}
      />

      {categoryTranslationsOpen && (
        <button
          type="button"
          onClick={handleSaveCategoryTranslations}
          disabled={isSavingCategoryTranslations}
          className="w-full py-2.5 bg-[var(--gold)] text-black text-[9px] font-bold uppercase tracking-widest rounded-xl hover:bg-white transition-colors cursor-pointer disabled:opacity-50"
        >
          {isSavingCategoryTranslations ? "Saving Translations..." : "Save Category Translations"}
        </button>
      )}
    </div>
  );

  // Synchronize parent-owned state (cart progress and campaign timers) from
  // the database; section-level state is hydrated inside its own hook.
  useEffect(() => {
    if (!storeSettings) return;

    if (storeSettings.cartProgressBarConfig) {
      try {
        const pb = typeof storeSettings.cartProgressBarConfig === "string"
          ? JSON.parse(storeSettings.cartProgressBarConfig)
          : storeSettings.cartProgressBarConfig;

        if (pb) {
          if (pb.tier1 !== undefined && setPbTier1) setPbTier1(Number(pb.tier1));
          if (pb.tier2 !== undefined && setPbTier2) setPbTier2(Number(pb.tier2));
          if (pb.tier2Discount !== undefined && setPbTier2Discount) setPbTier2Discount(Number(pb.tier2Discount));
          if (pb.tier3 !== undefined && setPbTier3) setPbTier3(Number(pb.tier3));
          if (pb.giftProductId !== undefined && setPbGiftProductId) setPbGiftProductId(pb.giftProductId ? String(pb.giftProductId) : "");
        }
      } catch (e) {
        console.warn("[SettingsTab] Failed to parse cartProgressBarConfig:", e);
      }
    }

    if (storeSettings.statsConfig) {
      try {
        const parsed = typeof storeSettings.statsConfig === "string"
          ? JSON.parse(storeSettings.statsConfig)
          : storeSettings.statsConfig;

        if (parsed) {
          if (parsed.title && setFlashTitle) setFlashTitle(parsed.title);
          if (parsed.badgeText && setFlashBadge) setFlashBadge(parsed.badgeText);
          if (parsed.endDate) {
            if (setFlashEndDate) setFlashEndDate(parsed.endDate);
            if (setUseCustomTimer) setUseCustomTimer(true);
          }
          if (parsed.dealBadge && setDealBadge) setDealBadge(parsed.dealBadge);
          if (parsed.dealEndDate) {
            if (setDealEndDate) setDealEndDate(parsed.dealEndDate);
            if (setUseDealCustomTimer) setUseDealCustomTimer(true);
          }
          if (parsed.trendingTitle && setTrendingTitle) setTrendingTitle(parsed.trendingTitle);
          if (parsed.trendingBadge && setTrendingBadge) setTrendingBadge(parsed.trendingBadge);
        }
      } catch (e) {
        console.warn("[SettingsTab] Failed to parse statsConfig:", e);
      }
    }
  }, [storeSettings, setFlashTitle, setFlashBadge, setFlashEndDate, setUseCustomTimer, setDealBadge, setDealEndDate, setUseDealCustomTimer, setTrendingTitle, setTrendingBadge, setPbGiftProductId, setPbTier1, setPbTier2, setPbTier2Discount, setPbTier3]);

  const buildSettingsPayload = () => ({
          storeName,
          storeLogoUrl,
          storeLogoDarkUrl,
          pwaIconUrl,
          supportEmail,
          contactPhone,
          ...bankWirePayload,
          ...bespokePayload,
          whatsappNumber,
          storeAddress,
          currencySymbol,
          cartProgressBarConfig: JSON.stringify({
            tier1: Number(pbTier1 || 150),
            tier2: Number(pbTier2 || 300),
            tier2Discount: Number(pbTier2Discount || 10),
            tier3: Number(pbTier3 || 500),
            giftProductId: pbGiftProductId ? Number(pbGiftProductId) : null,
          }),
          statsConfig: JSON.stringify({
            ...safeParseSettingsObject(storeSettings?.statsConfig),
            ...walletPayload,
            ...coShoppingPayload,
            title: flashTitle || "Flash Sale",
            badgeText: flashBadge || "Limited Private Selection",
            endDate: useCustomTimer && flashEndDate ? flashEndDate : null,
            dealBadge: dealBadge || "Deal of the Day",
            dealEndDate: useDealCustomTimer && dealEndDate ? dealEndDate : null,
            trendingTitle: trendingTitle || "Trending Now",
            trendingBadge: trendingBadge || "Store Favorites",
          }),
          ...socialToastPayload,
          ...deliveryPayload,
          ...currencyPayload,
          ...paymentMethodPayload,
          categoryCustomConfig,
          socialLinksConfig,
          paymentBadgesConfig,
          emailConfig: emailPayload,
          languageConfig: languagePayload,
          paymentConfig: paymentPayload,
          telegramConfig: telegramPayload,
          googleAuthConfig: googleAuthPayload,
  });

  const { isSaving: isSavingLocalSettings, setIsSaving: setIsSavingLocalSettings, saveSettings } = useSettingsSave(buildSettingsPayload);

  const handleSendTestEmail = async () => {
    if (!testEmailAddress) {
      showToast("Enter a test email address first.", "error");
      return;
    }
    setIsSendingTestEmail(true);
    try {
      const saved = await saveSettings();
      if (!saved.ok) {
        showToast(saved.error || "Could not save email settings before the test.", "error");
        return;
      }
      const res = await fetch("/api/admin/settings/test-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: testEmailAddress }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(`Test email sent to ${testEmailAddress}!`, "success");
      } else {
        showToast(data.error || "Test email failed. Check your email settings.", "error");
      }
    } catch {
      showToast("Test email failed. Check your connection and email settings.", "error");
    } finally {
      setIsSendingTestEmail(false);
    }
  };

  const handleTestStripe = async () => {
    setIsTestingStripe(true);
    setStripeTestResult("");
    try {
      const saved = await saveSettings();
      if (!saved.ok) {
        setStripeTestResult(`❌ ${saved.error || "Could not save gateway settings before the test."}`);
        return;
      }
      const res = await fetch("/api/admin/settings/test-stripe", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      setStripeTestResult(res.ok ? data.message : `❌ ${data.error || "Connection failed."}`);
    } catch {
      setStripeTestResult("❌ Connection failed.");
    } finally {
      setIsTestingStripe(false);
    }
  };

  const handleTestTelegram = async () => {
    setIsTestingTelegram(true);
    setTelegramTestResult("");
    try {
      const saved = await saveSettings();
      if (!saved.ok) {
        setTelegramTestResult(`❌ ${saved.error || "Could not save Telegram settings before the test."}`);
        return;
      }
      const res = await fetch("/api/admin/settings/test-telegram", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      setTelegramTestResult(res.ok ? data.message : `❌ ${data.error || "Test message failed."}`);
    } catch {
      setTelegramTestResult("❌ Test message failed.");
    } finally {
      setIsTestingTelegram(false);
    }
  };

  const handleTestGoogle = async () => {
    setIsTestingGoogle(true);
    setGoogleTestResult("");
    try {
      const saved = await saveSettings();
      if (!saved.ok) {
        setGoogleTestResult(`❌ ${saved.error || "Could not save Google settings before the test."}`);
        return;
      }
      const res = await fetch("/api/admin/settings/test-google", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      setGoogleTestResult(res.ok ? data.message : `❌ ${data.error || "Connection failed."}`);
    } catch {
      setGoogleTestResult("❌ Connection failed.");
    } finally {
      setIsTestingGoogle(false);
    }
  };

  const handleMasterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationErrors = validateGeneralSettings({
      supportEmail,
      contactPhone,
      whatsappNumber,
      socialLinksConfig,
    });
    if (validationErrors.length > 0) {
      showToast(validationErrors[0], "error");
      return;
    }

    setIsSavingLocalSettings(true);
    try {
      const saved = await saveSettings();
      if (saved.ok) {
        showToast("Store Settings & Campaign Timers saved successfully!", "success");
      } else {
        showToast(saved.error || "Failed to save settings.", "error");
      }
    } catch {
      showToast("Failed to save settings.", "error");
    } finally {
      setIsSavingLocalSettings(false);
    }
  };

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm text-left animate-fadein font-sans select-none">

      {/* Sticky top master header with bulk expand/collapse and save action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)]/40 pb-5 mb-6">
        <div>
          <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">
            Store Command Architecture
          </span>
          <h3 className="font-serif text-lg text-[var(--text)] font-semibold flex items-center gap-2">
            <Layers size={18} className="text-[var(--gold)]" />
            General Store Configuration
          </h3>
          <p className="text-xs text-[var(--muted)] mt-1 font-light">
            Click on any section card below to view or edit its settings.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={handleExpandAll}
            className="px-3 py-2 border border-[var(--border)] hover:border-[var(--gold)] text-[9px] font-bold uppercase tracking-wider rounded-xl bg-[var(--bg)] text-[var(--text)] transition-all cursor-pointer active:scale-95"
          >
            Expand All
          </button>

          <button
            type="button"
            onClick={handleCollapseAll}
            className="px-3 py-2 border border-[var(--border)] hover:border-red-500 text-[9px] font-bold uppercase tracking-wider rounded-xl bg-[var(--bg)] text-[var(--text)] hover:text-red-500 transition-all cursor-pointer active:scale-95"
          >
            Collapse All
          </button>

          <button
            type="button"
            onClick={handleMasterSubmit}
            disabled={isSavingLocalSettings}
            className="px-6 py-2.5 bg-[var(--gold)] text-black hover:bg-white text-[9.5px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
          >
            {isSavingLocalSettings ? "Saving Settings..." : "Save Configuration"}
          </button>
        </div>
      </div>

      <form onSubmit={handleMasterSubmit} className="space-y-4 text-xs font-sans">

        <BrandingSection
          open={Boolean(openSections["brand"])}
          onToggle={() => toggleSection("brand")}
          storeName={storeName}
          setStoreName={setStoreName}
          storeLogoUrl={storeLogoUrl}
          setStoreLogoUrl={setStoreLogoUrl}
          handleLogoUpload={handleLogoUpload}
          isUploadingLogo={isUploadingLogo}
          storeLogoDarkUrl={storeLogoDarkUrl}
          setStoreLogoDarkUrl={setStoreLogoDarkUrl}
          handleDarkLogoUpload={handleDarkLogoUpload}
          isUploadingDarkLogo={isUploadingDarkLogo}
          pwaIconUrl={pwaIconUrl || ""}
          setPwaIconUrl={setPwaIconUrl}
          isUploadingPwaIcon={isUploadingPwaIcon}
          handlePwaIconUpload={handlePwaIconUpload}
        />

        <EmailSection
          open={Boolean(openSections["email"])}
          onToggle={() => toggleSection("email")}
          emailConfig={emailConfig}
          setEmailConfig={setEmailConfig}
          testEmailAddress={testEmailAddress}
          setTestEmailAddress={setTestEmailAddress}
          onSendTestEmail={handleSendTestEmail}
          isSendingTestEmail={isSendingTestEmail}
        />

        <LanguageSection
          open={Boolean(openSections["language"])}
          onToggle={() => toggleSection("language")}
          enabledLanguages={enabledLanguages}
          setEnabledLanguages={setEnabledLanguages}
          defaultLanguage={defaultLanguage}
          setDefaultLanguage={setDefaultLanguage}
          customLanguages={customLanguages}
          addCustomLanguage={addCustomLanguage}
          removeCustomLanguage={removeCustomLanguage}
        />

        <CurrencySection
          open={Boolean(openSections["currency"])}
          onToggle={() => toggleSection("currency")}
          currencyCode={currencyCode}
          setCurrencyCode={setCurrencyCode}
          currencySymbol={currencySymbol}
          setCurrencySymbol={setCurrencySymbol}
          autoConvertRates={autoConvertRates}
          setAutoConvertRates={setAutoConvertRates}
          customCurrencies={customCurrencies}
          addCustomCurrency={addCustomCurrency}
          removeCustomCurrency={removeCustomCurrency}
        />

        <WalletSection
          open={Boolean(openSections["loyalty"])}
          onToggle={() => toggleSection("loyalty")}
          walletEnabled={walletEnabled}
          setWalletEnabled={setWalletEnabled}
          showWalletBanners={showWalletBanners}
          setShowWalletBanners={setShowWalletBanners}
          cashbackPercent={cashbackPercent}
          setCashbackPercent={setCashbackPercent}
          welcomeBonusAmount={welcomeBonusAmount}
          setWelcomeBonusAmount={setWelcomeBonusAmount}
          currencySymbol={currencySymbol}
        />

        <CoShoppingSection
          open={Boolean(openSections["pdp_features"])}
          onToggle={() => toggleSection("pdp_features")}
          coShoppingEnabled={coShoppingEnabled}
          setCoShoppingEnabled={setCoShoppingEnabled}
        />

        <BespokeSection
          open={Boolean(openSections["bespoke"])}
          onToggle={() => toggleSection("bespoke")}
          monogramFee={monogramFee}
          setMonogramFee={setMonogramFee}
          mtmPercent={mtmPercent}
          setMtmPercent={setMtmPercent}
          currencySymbol={currencySymbol}
        />

        <PaymentGatewaysSection
          open={Boolean(openSections["gateways"])}
          onToggle={() => toggleSection("gateways")}
          enableOnlinePayment={enableOnlinePayment}
          setEnableOnlinePayment={setEnableOnlinePayment}
          onlinePaymentTitle={onlinePaymentTitle}
          setOnlinePaymentTitle={setOnlinePaymentTitle}
          onlinePaymentMethodsText={onlinePaymentMethodsText}
          setOnlinePaymentMethodsText={setOnlinePaymentMethodsText}
          enableMfs={enableMfs}
          setEnableMfs={setEnableMfs}
          enableBankWire={enableBankWire}
          setEnableBankWire={setEnableBankWire}
          enableCod={enableCod}
          setEnableCod={setEnableCod}
          bnplEmiBanksText={bnplEmiBanksText}
          setBnplEmiBanksText={setBnplEmiBanksText}
          translationsSlot={gatewayTranslationsSlot}
        />

        <PaymentKeysSection
          open={Boolean(openSections["gateway_keys"])}
          onToggle={() => toggleSection("gateway_keys")}
          paymentConfig={paymentConfig}
          setPaymentConfig={setPaymentConfig}
          onTestStripe={handleTestStripe}
          isTestingStripe={isTestingStripe}
          stripeTestResult={stripeTestResult}
        />

        <TelegramSection
          open={Boolean(openSections["telegram"])}
          onToggle={() => toggleSection("telegram")}
          telegramConfig={telegramConfig}
          setTelegramConfig={setTelegramConfig}
          onTestTelegram={handleTestTelegram}
          isTestingTelegram={isTestingTelegram}
          telegramTestResult={telegramTestResult}
        />

        <GoogleAuthSection
          open={Boolean(openSections["google_auth"])}
          onToggle={() => toggleSection("google_auth")}
          googleAuthConfig={googleAuthConfig}
          setGoogleAuthConfig={setGoogleAuthConfig}
          onTestGoogle={handleTestGoogle}
          isTestingGoogle={isTestingGoogle}
          googleTestResult={googleTestResult}
        />

        <BankWireSection
          open={Boolean(openSections["bank_wire"])}
          onToggle={() => toggleSection("bank_wire")}
          bankName={bankName}
          setBankName={setBankName}
          bankAccName={bankAccName}
          setBankAccName={setBankAccName}
          bankAccNumber={bankAccNumber}
          setBankAccNumber={setBankAccNumber}
          bankRoutingSwift={bankRoutingSwift}
          setBankRoutingSwift={setBankRoutingSwift}
          bankInstructions={bankInstructions}
          setBankInstructions={setBankInstructions}
        />

        <CartMilestonesSection
          open={Boolean(openSections["cart_gamification"])}
          onToggle={() => toggleSection("cart_gamification")}
          pbTier1={pbTier1}
          setPbTier1={setPbTier1}
          pbTier2={pbTier2}
          setPbTier2={setPbTier2}
          pbTier2Discount={pbTier2Discount}
          setPbTier2Discount={setPbTier2Discount}
          pbTier3={pbTier3}
          setPbTier3={setPbTier3}
          pbGiftProductId={pbGiftProductId}
          setPbGiftProductId={setPbGiftProductId}
          products={products}
          currencySymbol={currencySymbol}
        />

        <DeliverySection
          open={Boolean(openSections["delivery"])}
          onToggle={() => toggleSection("delivery")}
          deliveryCutoffHour={deliveryCutoffHour}
          setDeliveryCutoffHour={setDeliveryCutoffHour}
          deliveryStartDays={deliveryStartDays}
          setDeliveryStartDays={setDeliveryStartDays}
          deliveryEndDays={deliveryEndDays}
          setDeliveryEndDays={setDeliveryEndDays}
        />

        <SocialToastSection
          open={Boolean(openSections["social_toast"])}
          onToggle={() => toggleSection("social_toast")}
          enableSocialToast={enableSocialToast}
          setEnableSocialToast={setEnableSocialToast}
          socialToastMode={socialToastMode}
          setSocialToastMode={setSocialToastMode}
          socialToastInterval={socialToastInterval}
          setSocialToastInterval={setSocialToastInterval}
          socialToastNames={socialToastNames}
          setSocialToastNames={setSocialToastNames}
          socialToastCities={socialToastCities}
          setSocialToastCities={setSocialToastCities}
        />

        <CampaignTimersSection
          open={Boolean(openSections["campaigns"])}
          onToggle={() => toggleSection("campaigns")}
          flashTitle={flashTitle}
          setFlashTitle={setFlashTitle}
          flashBadge={flashBadge}
          setFlashBadge={setFlashBadge}
          flashEndDate={flashEndDate}
          setFlashEndDate={setFlashEndDate}
          useCustomTimer={useCustomTimer}
          setUseCustomTimer={setUseCustomTimer}
          dealBadge={dealBadge}
          setDealBadge={setDealBadge}
          dealEndDate={dealEndDate}
          setDealEndDate={setDealEndDate}
          useDealCustomTimer={useDealCustomTimer}
          setUseDealCustomTimer={setUseDealCustomTimer}
          translationsSlot={campaignTranslationsSlot}
        />

        <SocialLinksSection
          open={Boolean(openSections["social_links"])}
          onToggle={() => toggleSection("social_links")}
          socialLinksConfig={socialLinksConfig}
          setSocialLinksConfig={setSocialLinksConfig}
          storeSettings={storeSettings}
        />

        <PaymentBadgesSection
          open={Boolean(openSections["payment_badges"])}
          onToggle={() => toggleSection("payment_badges")}
          paymentBadgesConfig={paymentBadgesConfig}
          setPaymentBadgesConfig={setPaymentBadgesConfig}
          storeSettings={storeSettings}
        />

        <CategoryOverridesSection
          open={Boolean(openSections["category_overrides"])}
          onToggle={() => toggleSection("category_overrides")}
          categoryCustomConfig={categoryCustomConfig}
          setCategoryCustomConfig={setCategoryCustomConfig}
          storeSettings={storeSettings}
          products={products}
          translationsSlot={categoryTranslationsSlot}
        />

        <ContactInfoSection
          open={Boolean(openSections["contact_info"])}
          onToggle={() => toggleSection("contact_info")}
          supportEmail={supportEmail}
          setSupportEmail={setSupportEmail}
          contactPhone={contactPhone}
          setContactPhone={setContactPhone}
          whatsappNumber={whatsappNumber}
          setWhatsappNumber={setWhatsappNumber}
          storeAddress={storeAddress}
          setStoreAddress={setStoreAddress}
        />

        {/* Bottom Save Action Bar */}
        <div className="flex justify-end pt-4 border-t border-[var(--border)]/40 mt-6 select-none">
          <button 
            type="submit" 
            disabled={isSavingLocalSettings}
            className="w-full sm:w-auto px-8 py-3.5 bg-[var(--gold)] text-black hover:bg-white text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
          >
            {isSavingLocalSettings ? "Saving Settings..." : "Save Store Configuration"}
          </button>
        </div>

      </form>
    </div>
  );
}
