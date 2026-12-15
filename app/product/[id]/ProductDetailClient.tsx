// app/product/[id]/ProductDetailClient.tsx
//
// Product detail page. Uses a two-column desktop layout (gallery on the
// left, sticky purchase panel on the right) and a linear mobile flow.
// Handles variant/size selection, personalization (gift wrap, monogram,
// made-to-measure), BNPL/EMI, live viewer counts, delivery estimation,
// and dynamic pricing.

"use client";

import React, { useState, useEffect, useRef } from "react";
import { trackViewItem } from "@/lib/analytics";
import { useRouter } from "next/navigation";

import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import dynamic from "next/dynamic";
import type {
  Product,
  StoreOutlet,
  SizeChartTemplate,
  StoreSettings,
  ProductReview,
  ProductQuestion,
} from "@/types/ecommerce";
import { RecentlyViewed } from "@/components/RecentlyViewed";

import { ArrowLeft } from "lucide-react";
import { TrustBadges } from "@/components/product/TrustBadges";
import { SpecsAccordions } from "@/components/product/SpecsAccordions";
import { BuyPanel } from "@/components/product/BuyPanel";
import { PdpGalleryStage } from "@/components/product/PdpGalleryStage";
import { PdpModals } from "@/components/product/PdpModals";
import { PdpLightbox } from "@/components/product/PdpLightbox";
import { PdpMonogramPreview } from "@/components/product/PdpMonogramPreview";
import { PdpStickyBar } from "@/components/product/PdpStickyBar";
import { PdpRelatedCarousel } from "@/components/product/PdpRelatedCarousel";
import { PdpBand, PDP_CONTAINER } from "@/components/product/PdpBand";

import { useProductSelection } from "@/hooks/product/useProductSelection";
import { useProductPricing } from "@/hooks/product/useProductPricing";
import { useProductGallery } from "@/hooks/product/useProductGallery";
import { useProductCartActions } from "@/hooks/product/useProductCartActions";
import { useProductUrgency } from "@/hooks/product/useProductUrgency";
import { useProductDelivery } from "@/hooks/product/useProductDelivery";
import { useProductZipCheck } from "@/hooks/product/useProductZipCheck";
import { useProductReviewsSummary } from "@/hooks/product/useProductReviewsSummary";
import { isMixAndMatchEnabled, isPassportEnabled, isSourcingMapEnabled, isCoShoppingEnabled } from "@/lib/pdpFeatures";

// Feature sections rendered further down the page.
const MixAndMatch = dynamic(() => import("@/components/MixAndMatch").then((m) => m.MixAndMatch), { ssr: false });
const AtelierProductPassport = dynamic(() => import("@/components/AtelierProductPassport").then((m) => m.AtelierProductPassport), { ssr: false });
const AtelierSourcingMap = dynamic(() => import("@/components/AtelierSourcingMap").then((m) => m.AtelierSourcingMap), { ssr: false });
const AtelierCoShopping = dynamic(() => import("@/components/AtelierCoShopping").then((m) => m.AtelierCoShopping), { ssr: false });

interface ProductDetailClientProps {
  productId: string;
  staticProduct: Product | null;
  initialRelatedProducts?: Product[];
  initialOutlets?: StoreOutlet[];
  initialSizeCharts?: SizeChartTemplate[];
  initialStoreSettings?: StoreSettings | null;
  initialReviews?: ProductReview[];
  initialQuestions?: ProductQuestion[];
}

export default function ProductDetailClient({
  productId,
  staticProduct,
  initialRelatedProducts = [],
  initialOutlets = [],
  initialSizeCharts = [],
  initialStoreSettings,
  initialReviews = [],
  initialQuestions = [],
}: ProductDetailClientProps) {
  const router = useRouter();
  const { products: allProducts, sizeCharts: contextSizeCharts, storeSettings: contextStoreSettings } = useProducts();
  const { language, t } = useTranslation();

  // Server-provided values take priority; context data is the fallback for
  // client-side navigations where the page wasn't re-fetched.
  const storeSettings = initialStoreSettings || contextStoreSettings;
  const sizeCharts = initialSizeCharts.length > 0 ? initialSizeCharts : contextSizeCharts;
  const storeName = storeSettings?.storeName || "Maison";
  const currency = storeSettings?.currencySymbol || "$";
  const product = (staticProduct || allProducts.find((p) => String(p.id) === productId)) ?? null;

  // Modal open/close flags.
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [consultationOpen, setConsultationOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [storeCheckOpen, setStoreCheckOpen] = useState(false);
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [is360Open, setIs360Open] = useState(false);
  const [bnplModalOpen, setBnplModalOpen] = useState(false);
  const [activeBnplTab, setActiveBnplTab] = useState<"klarna" | "afterpay" | "emi">("klarna");
  const [isMonogramFocused, setIsMonogramFocused] = useState(false);
  const [skuCopied, setSkuCopied] = useState(false);

  const [expandedTabIndices, setExpandedTabIndices] = useState<Record<number, boolean>>({ 0: true });

  const mainBuySectionRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const sel = useProductSelection({ productId, product, initialOutlets, mainBuySectionRef, setExpandedTabIndices });
  const pricing = useProductPricing({ product, currency, selectedVariantIndex: sel.selectedVariantIndex, selectedSize: sel.selectedSize, selectedSpecs: sel.selectedSpecs, monogramEnabled: sel.monogramEnabled, mtmActive: sel.mtmActive, mtmPremium: sel.mtmPremium, initialRelatedProducts, storeSettings });
  const gallery = useProductGallery({ product, activeVariant: pricing.activeVariant, safeVariants: pricing.safeVariants, selectedVariantIndex: sel.selectedVariantIndex, setSelectedVariantIndex: sel.setSelectedVariantIndex, productId });
  const cart = useProductCartActions({ product, activeVariant: pricing.activeVariant, selectedSize: sel.selectedSize, selectedSpecs: sel.selectedSpecs, giftWrap: sel.giftWrap, giftNote: sel.giftNote, giftRibbonColor: sel.giftRibbonColor, monogramEnabled: sel.monogramEnabled, monogramText: sel.monogramText, monogramFont: sel.monogramFont, monogramFoil: sel.monogramFoil, mtmActive: sel.mtmActive, mtmSpecs: sel.mtmSpecs, finalPriceWithAddons: pricing.finalPriceWithAddons, RIBBON_OPTIONS: sel.RIBBON_OPTIONS, setIsMonogramFocused, setAdded: sel.setAdded });
  const urgency = useProductUrgency({ product });
  const delivery = useProductDelivery({ storeSettings, language });
  const zip = useProductZipCheck({ storeSettings, currency });
  const reviews = useProductReviewsSummary({ product, setExpandedTabIndices });

  const { outlets, selectedSize, setSelectedSize, showStickyBar, toggleTabIndex } = sel;
  const { activeVariant, relatedProducts, finalPriceWithAddons } = pricing;
  const { arModalOpen, setArModalOpen } = gallery;

  useEffect(() => {
    if (product) {
      trackViewItem({
        id: product.id,
        title: product.title,
        category: product.category,
        price: product.price,
        currency: currency,
      });
    }
  }, [product, currency]);

  if (!product) return null;

  // Feature-band gates are resolved here, not inside the modules, so a
  // disabled section renders no PdpBand at all — no empty ~112-160px stripe,
  // no wasted dynamic-chunk download. Each helper mirrors its module's own
  // early-return logic (lib/pdpFeatures.ts is the shared source of truth).
  const showMixAndMatch = isMixAndMatchEnabled(product);
  const showPassport = isPassportEnabled(product);
  const showSourcingMap = isSourcingMapEnabled(product);
  const showCoShopping = isCoShoppingEnabled(storeSettings);

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-20 sm:pt-24 md:pt-28 pb-20 md:pb-16 font-sans text-left">
      {/* Constrained luxury container: wide gutters on every screen, stepping
          up on xl/2xl monitors so big desktops stay balanced, never stretched. */}
      <div className={PDP_CONTAINER}>
        
        {/* Back navigation */}
        <div className="mb-8 flex justify-between items-center border-b border-[var(--border)]/60 pb-5">
          <button
            type="button"
            onClick={() => router.push("/shop")}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[var(--gold)] hover:opacity-80 font-bold cursor-pointer"
          >
            <ArrowLeft size={12} /> {t("product.backToCollection", "Back to Collection")}
          </button>
        </div>

        {/* Desktop: 12-column grid. Mobile: single column with the buy panel
            appearing first via `order-*` classes. */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 lg:gap-14 items-start">
          
          {/* Left column — gallery + (desktop-only) trust badges & tabs */}
          <div className="md:col-span-7 flex flex-col gap-6 w-full">
            <PdpGalleryStage product={product} currency={currency} sel={sel} pricing={pricing} gallery={gallery} setIs360Open={setIs360Open} />

            {/* On desktop/tablet the trust badges and accordions live under the gallery. */}
            <div className="hidden md:flex flex-col gap-6 w-full pt-4">
              <TrustBadges product={product} storeSettings={storeSettings} />
              <SpecsAccordions product={product} expandedTabIndices={expandedTabIndices} toggleTabIndex={toggleTabIndex} qaCount={reviews.qaCount} reviewsCount={reviews.reviewsCount}
                initialReviews={initialReviews} initialQuestions={initialQuestions} />
            </div>
          </div>

          {/* Right column — sticky buy panel on desktop */}
          <div className="md:col-span-5 md:sticky md:top-24 flex flex-col gap-6 w-full text-left">
            <BuyPanel
              product={product}
              currency={currency}
              storeName={storeName}
              storeSettings={storeSettings}
              skuCopied={skuCopied}
              setSkuCopied={setSkuCopied}
              mainBuySectionRef={mainBuySectionRef}
              setIsMonogramFocused={setIsMonogramFocused}
              setSizeChartOpen={setSizeChartOpen}
              setConsultationOpen={setConsultationOpen}
              setShareModalOpen={setShareModalOpen}
              setStoreCheckOpen={setStoreCheckOpen}
              setBnplModalOpen={setBnplModalOpen}
              setActiveBnplTab={setActiveBnplTab}
              setWaitlistOpen={setWaitlistOpen}
              sel={sel}
              pricing={pricing}
              reviews={reviews}
              cart={cart}
              urgency={urgency}
              delivery={delivery}
              zip={zip}
            />

            {/* On mobile the trust badges and accordions move below the panel. */}
            <div className="flex md:hidden flex-col gap-6 w-full pt-4">
              <TrustBadges product={product} storeSettings={storeSettings} />
              <SpecsAccordions product={product} expandedTabIndices={expandedTabIndices} toggleTabIndex={toggleTabIndex} qaCount={reviews.qaCount} reviewsCount={reviews.reviewsCount}
                initialReviews={initialReviews} initialQuestions={initialQuestions} />
            </div>
          </div>

        </div>
      </div>

      {/* Full-bleed editorial bands below the fold: each module owns the entire
          viewport width while its content stays aligned with the grid above.
          Alternating tones give the page a deliberate contract — expand rhythm. */}
      {showMixAndMatch && (
        <PdpBand tone="default">
          <MixAndMatch currentProduct={product} allProducts={allProducts} />
        </PdpBand>
      )}

      {showPassport && (
        <PdpBand tone="muted">
          <AtelierProductPassport product={product} />
        </PdpBand>
      )}

      {showSourcingMap && (
        <PdpBand tone="default">
          <AtelierSourcingMap product={product} />
        </PdpBand>
      )}

      {showCoShopping && (
        <PdpBand tone="muted">
          <AtelierCoShopping product={product} allProducts={allProducts} />
        </PdpBand>
      )}

      <PdpBand tone="default">
        <PdpRelatedCarousel relatedProducts={relatedProducts} scrollRef={scrollRef} />
      </PdpBand>

      <PdpBand tone="muted">
        <RecentlyViewed currentProductId={product.id} />
      </PdpBand>

      <PdpModals
        product={product}
        allProducts={allProducts}
        sizeCharts={sizeCharts}
        activeVariant={activeVariant}
        selectedSize={selectedSize}
        currency={currency}
        storeName={storeName}
        storeSettings={storeSettings}
        outlets={outlets}
        finalPriceWithAddons={finalPriceWithAddons}
        showStickyBar={showStickyBar}
        sizeChartOpen={sizeChartOpen}
        consultationOpen={consultationOpen}
        shareModalOpen={shareModalOpen}
        storeCheckOpen={storeCheckOpen}
        bnplModalOpen={bnplModalOpen}
        waitlistOpen={waitlistOpen}
        arModalOpen={arModalOpen}
        is360Open={is360Open}
        activeBnplTab={activeBnplTab}
        setSizeChartOpen={setSizeChartOpen}
        setConsultationOpen={setConsultationOpen}
        setShareModalOpen={setShareModalOpen}
        setStoreCheckOpen={setStoreCheckOpen}
        setBnplModalOpen={setBnplModalOpen}
        setActiveBnplTab={setActiveBnplTab}
        setWaitlistOpen={setWaitlistOpen}
        setArModalOpen={setArModalOpen}
        setIs360Open={setIs360Open}
        setSelectedSize={setSelectedSize}
      />

      <PdpLightbox product={product} pricing={pricing} gallery={gallery} />

      <PdpMonogramPreview product={product} sel={sel} pricing={pricing} isMonogramFocused={isMonogramFocused} setIsMonogramFocused={setIsMonogramFocused} />

      <PdpStickyBar product={product} currency={currency} showStickyBar={showStickyBar} onWaitlistClick={() => setWaitlistOpen(true)} sel={sel} pricing={pricing} cart={cart} />
    </div>
  );
}
