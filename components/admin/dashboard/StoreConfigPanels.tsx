// components/admin/dashboard/StoreConfigPanels.tsx
//
// Store configuration surfaces (settings, newsletter, craftsmanship,
// trust badges, footer). All five tabs share one data hook, so a single
// panel component owns it and renders whichever config tab is active;
// the hook stays mounted (state preserved across tab switches).

"use client";

import type { TabType } from "@/components/admin/dashboard/dashboardTypes";
import { useProducts } from "@/context/ProductsContext";
import type { useAdminZonesCoupons } from "@/hooks/admin/useAdminZonesCoupons";
import { useAdminStoreConfig } from "@/hooks/admin/useAdminStoreConfig";

import {
  SettingsTab,
  NewsletterConfigTab,
  CraftsmanshipTab,
  TrustBadgesTab,
  FooterConfigTab,
} from "@/components/admin/dashboard/tabRegistry";

export const StoreConfigPanels = ({ activeTab, coupons }: { activeTab: TabType; coupons: ReturnType<typeof useAdminZonesCoupons>["coupons"] }) => {
  const { products, storeSettings } = useProducts();
  const {
    adminTrustBadges,
    setAdminTrustBadges,
    footerBrandDesc,
    setFooterBrandDesc,
    footerCopyrightText,
    setFooterCopyrightText,
    footerNavColumns,
    setFooterNavColumns,
    storeName,
    setStoreName,
    storeLogoUrl,
    setStoreLogoUrl,
    storeLogoDarkUrl,
    setStoreLogoDarkUrl,
    isUploadingDarkLogo,
    isUploadingLogo,
    pwaIconUrl,
    setPwaIconUrl,
    isUploadingPwaIcon,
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
    isSavingSettings,
    isCraftsmanshipDirty,
    handleSaveTrustBadges,
    handleSaveFooterConfig,
    footerTranslationsOpen,
    setFooterTranslationsOpen,
    footerTranslationsActiveLang,
    setFooterTranslationsActiveLang,
    footerTranslationDrafts,
    footerTranslationsEdited,
    updateFooterTranslationField,
    updateFooterTranslationNav,
    handleLogoUpload,
    handleDarkLogoUpload,
    handlePwaIconUpload,
    handleSaveStoreSettings,
  } = useAdminStoreConfig({ active: ["settings", "newsletter_config", "craftsmanship", "footer_config", "trust_badges"].includes(activeTab) });

  return (
    <>
      {activeTab === "settings" && (
        <SettingsTab
          storeName={storeName}
          setStoreName={setStoreName}
          storeLogoUrl={storeLogoUrl}
          setStoreLogoUrl={setStoreLogoUrl}
          storeLogoDarkUrl={storeLogoDarkUrl}
          setStoreLogoDarkUrl={setStoreLogoDarkUrl}
          supportEmail={supportEmail}
          setSupportEmail={setSupportEmail}
          storeAddress={storeAddress}
          setStoreAddress={setStoreAddress}
          contactPhone={contactPhone}
          setContactPhone={setContactPhone}
          whatsappNumber={whatsappNumber}
          setWhatsappNumber={setWhatsappNumber}
          currencySymbol={currencySymbol}
          setCurrencySymbol={setCurrencySymbol}
          handleLogoUpload={handleLogoUpload}
          handleDarkLogoUpload={handleDarkLogoUpload}
          handleSaveStoreSettings={handleSaveStoreSettings}
          isSavingSettings={isSavingSettings}
          isUploadingLogo={isUploadingLogo}
          isUploadingDarkLogo={isUploadingDarkLogo}
          pbGiftProductId={pbGiftProductId}
          setPbGiftProductId={setPbGiftProductId}
          pbTier1={pbTier1}
          setPbTier1={setPbTier1}
          pbTier2={pbTier2}
          setPbTier2={setPbTier2}
          pbTier2Discount={pbTier2Discount}
          setPbTier2Discount={setPbTier2Discount}
          pbTier3={pbTier3}
          setPbTier3={setPbTier3}
          products={products}
          storeSettings={storeSettings}
          flashTitle={flashTitle}
          setFlashTitle={setFlashTitle}
          flashBadge={flashBadge}
          setFlashBadge={setFlashBadge}
          flashEndDate={flashEndDate}
          setFlashEndDate={setFlashEndDate}
          useCustomTimer={useCustomTimer}
          setUseCustomTimer={setUseCustomTimer}
          socialLinksConfig={socialLinksConfig}
          setSocialLinksConfig={setSocialLinksConfig}
          paymentBadgesConfig={paymentBadgesConfig}
          setPaymentBadgesConfig={setPaymentBadgesConfig}
          categoryCustomConfig={categoryCustomConfig}
          setCategoryCustomConfig={setCategoryCustomConfig}
          dealBadge={dealBadge}
          setDealBadge={setDealBadge}
          dealEndDate={dealEndDate}
          setDealEndDate={setDealEndDate}
          useDealCustomTimer={useDealCustomTimer}
          setUseDealCustomTimer={setUseDealCustomTimer}
          trendingTitle={trendingTitle}
          setTrendingTitle={setTrendingTitle}
          trendingBadge={trendingBadge}
          setTrendingBadge={setTrendingBadge}
          pwaIconUrl={pwaIconUrl}
          setPwaIconUrl={setPwaIconUrl}
          isUploadingPwaIcon={isUploadingPwaIcon}
          handlePwaIconUpload={handlePwaIconUpload}
        />
      )}

      {activeTab === "newsletter_config" && (
        <NewsletterConfigTab
          handleSaveStoreSettings={handleSaveStoreSettings}
          isSavingSettings={isSavingSettings}
          newsletterCouponCode={newsletterCouponCode}
          newsletterCtaText={newsletterCtaText}
          newsletterDesc={newsletterDesc}
          newsletterSubtitle={newsletterSubtitle}
          newsletterTitle={newsletterTitle}
          setNewsletterCouponCode={setNewsletterCouponCode}
          setNewsletterCtaText={setNewsletterCtaText}
          setNewsletterDesc={setNewsletterDesc}
          setNewsletterSubtitle={setNewsletterSubtitle}
          setNewsletterTitle={setNewsletterTitle}
          coupons={coupons}
        />
      )}

      {activeTab === "craftsmanship" && (
        <CraftsmanshipTab
          craftsmanshipCtaLink={craftsmanshipCtaLink}
          craftsmanshipCtaText={craftsmanshipCtaText}
          craftsmanshipPosterSrc={craftsmanshipPosterSrc}
          craftsmanshipSubtitle={craftsmanshipSubtitle}
          craftsmanshipTitle={craftsmanshipTitle}
          craftsmanshipVideoSrc={craftsmanshipVideoSrc}
          handleSaveStoreSettings={handleSaveStoreSettings}
          isCraftsmanshipDirty={isCraftsmanshipDirty}
          isSavingSettings={isSavingSettings}
          setCraftsmanshipCtaLink={setCraftsmanshipCtaLink}
          setCraftsmanshipCtaText={setCraftsmanshipCtaText}
          setCraftsmanshipPosterSrc={setCraftsmanshipPosterSrc}
          setCraftsmanshipSubtitle={setCraftsmanshipSubtitle}
          setCraftsmanshipTitle={setCraftsmanshipTitle}
          setCraftsmanshipVideoSrc={setCraftsmanshipVideoSrc}
        />
      )}

      {activeTab === "trust_badges" && (
        <TrustBadgesTab
          adminTrustBadges={adminTrustBadges}
          handleSaveTrustBadges={handleSaveTrustBadges}
          isSavingSettings={isSavingSettings}
          setAdminTrustBadges={setAdminTrustBadges}
        />
      )}

      {activeTab === "footer_config" && (
        <FooterConfigTab
          footerBrandDesc={footerBrandDesc}
          footerCopyrightText={footerCopyrightText}
          footerNavColumns={footerNavColumns}
          handleSaveFooterConfig={handleSaveFooterConfig}
          isSavingSettings={isSavingSettings}
          setFooterBrandDesc={setFooterBrandDesc}
          setFooterCopyrightText={setFooterCopyrightText}
          setFooterNavColumns={setFooterNavColumns}
          translationsOpen={footerTranslationsOpen}
          onToggleTranslations={() => setFooterTranslationsOpen(!footerTranslationsOpen)}
          translationsController={{
            activeLang: footerTranslationsActiveLang,
            drafts: footerTranslationDrafts,
            edited: footerTranslationsEdited,
            onLangChange: setFooterTranslationsActiveLang,
            onFieldChange: updateFooterTranslationField,
            onNavChange: updateFooterTranslationNav,
          }}
        />
      )}
    </>
  );
};
