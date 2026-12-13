"use client";

  // The buy panel is rendered inside the sticky right column on desktop
  // and inline on mobile.

import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { BundleBuilder } from "@/components/BundleBuilder";
import {
  Award, Calendar, Check, Copy, Eye, Flame, Heart, MapPin, Ruler, Share2, Sparkles, Star, StarHalf, Truck
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";
import { localizeText } from "@/lib/i18n-content";
import { getDynamicPrice } from "@/lib/data";
import { GOLD, getFontStyle } from "@/lib/productPresentation";
import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import type { Product, StoreSettings } from "@/types/ecommerce";
import type { SelectionModel } from "@/hooks/product/useProductSelection";
import type { PricingModel } from "@/hooks/product/useProductPricing";
import type { CartModel } from "@/hooks/product/useProductCartActions";
import type { UrgencyModel } from "@/hooks/product/useProductUrgency";
import type { DeliveryModel } from "@/hooks/product/useProductDelivery";
import type { ZipModel } from "@/hooks/product/useProductZipCheck";
import type { ReviewsModel } from "@/hooks/product/useProductReviewsSummary";

const AtelierMadeToMeasure = dynamic(() => import("@/components/AtelierMadeToMeasure").then((m) => m.AtelierMadeToMeasure), { ssr: false });

interface BuyPanelProps {
  product: Product;
  currency: string;
  storeName: string;
  storeSettings: StoreSettings | null;
  skuCopied: boolean;
  setSkuCopied: Dispatch<SetStateAction<boolean>>;
  mainBuySectionRef: MutableRefObject<HTMLDivElement | null>;
  setIsMonogramFocused: Dispatch<SetStateAction<boolean>>;
  setSizeChartOpen: Dispatch<SetStateAction<boolean>>;
  setConsultationOpen: Dispatch<SetStateAction<boolean>>;
  setShareModalOpen: Dispatch<SetStateAction<boolean>>;
  setStoreCheckOpen: Dispatch<SetStateAction<boolean>>;
  setBnplModalOpen: Dispatch<SetStateAction<boolean>>;
  setActiveBnplTab: Dispatch<SetStateAction<"klarna" | "afterpay" | "emi">>;
  setWaitlistOpen: Dispatch<SetStateAction<boolean>>;
  sel: SelectionModel;
  pricing: PricingModel;
  reviews: ReviewsModel;
  cart: CartModel;
  urgency: UrgencyModel;
  delivery: DeliveryModel;
  zip: ZipModel;
}

export function BuyPanel({ product, currency, storeName, storeSettings, skuCopied, setSkuCopied, mainBuySectionRef, setIsMonogramFocused, setSizeChartOpen, setConsultationOpen, setShareModalOpen, setStoreCheckOpen, setBnplModalOpen, setActiveBnplTab, setWaitlistOpen, sel, pricing, reviews, cart, urgency, delivery, zip }: BuyPanelProps) {
  const { t, language } = useTranslation();
  const { showToast } = useFeedback();
  const { addToCart, setCartOpen, toggleWishlist } = useCart();
  const { selectedVariantIndex, setSelectedVariantIndex, selectedSize, setSelectedSize, selectedSpecs, setSelectedSpecs, added, giftWrap, setGiftWrap, giftNote, setGiftNote, giftRibbonColor, setGiftRibbonColor, RIBBON_OPTIONS, monogramEnabled, setMonogramEnabled, monogramText, setMonogramText, monogramFont, setMonogramFont, monogramFoil, setMonogramFoil, setMtmActive, setMtmSpecs, setMtmPremium, ribbonLabel } = sel;
  const { safeVariants, activeVariant, currentOldPrice, currentStock, discountPct, dynamicMonogramFee, finalPriceWithAddons, hasDiscount, hasKlarna, hasAfterpay, hasEmi, isAnyBnplActive, isWishlisted, bnplButtonInfo } = pricing;
  const { avgRating, handleScrollToReviews, reviewsCount } = reviews;
  const { handleAddToCart, handleBuyNow } = cart;
  const { viewers, viewerDelta, displaySoldCount, soldIncremented } = urgency;
  const { deliveryCountdown, estimatedDeliveryDates, dispatchText } = delivery;
  const { zipCodeInput, setZipCodeInput, zipCheckResult, handleZipCheck } = zip;

  const renderStarRating = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    // Treat 0.3–0.8 as a half star; anything outside that rounds up or down.
    const hasHalfStar = rating % 1 >= 0.3 && rating % 1 <= 0.8;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<Star key={i} size={14} fill="currentColor" className="text-[var(--gold)]" />);
      } else if (i === fullStars && hasHalfStar) {
        stars.push(<StarHalf key={i} size={14} fill="currentColor" className="text-[var(--gold)]" />);
      } else {
        stars.push(<Star key={i} size={14} fill="none" className="text-[var(--gold)]" />);
      }
    }
    return stars;
  };

  return (
    <div className="flex flex-col gap-6 text-left font-sans w-full">
      <div className="space-y-2">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <Link
            href={`/shop?category=${encodeURIComponent(product.category)}`}
            className="text-[10px] tracking-[0.25em] text-[var(--gold)] hover:text-[var(--text)] hover:underline uppercase block font-bold transition-colors flex items-center gap-1.5"
          >
            📂 {localizeText(product, language, "category", product.category)}
          </Link>

          {product.sku && (
            <button
              type="button"
              onClick={async (e) => {
                e.stopPropagation();
                if (typeof window !== "undefined" && product.sku) {
                  await navigator.clipboard.writeText(product.sku);
                  setSkuCopied(true);
                  showToast(t("pdp.skuCopiedToast", "SKU #{sku} copied to clipboard.").replace("{sku}", product.sku), "success");
                  setTimeout(() => setSkuCopied(false), 2000);
                }
              }}
              className="inline-flex items-center gap-1.5 text-[9px] tracking-widest text-[var(--muted)] hover:text-[var(--gold)] uppercase font-mono bg-[var(--card-bg)] px-2.5 py-1 border border-[var(--border)] hover:border-[var(--gold)] rounded-lg transition-all cursor-pointer group/sku active:scale-95 shadow-sm"
              title={t("pdp.skuCopyTitle", "Click to copy SKU ID")}
            >
              <span>SKU: {product.sku}</span>
              {skuCopied ? (
                <Check size={11} className="text-green-500 font-bold" />
              ) : (
                <Copy size={11} className="text-[var(--muted)] group-hover/sku:text-[var(--gold)] transition-colors" />
              )}
            </button>
          )}
        </div>

        {/* "Top Rated" badge shows only when real reviews back the rating. */}
        {product.rating >= 4.7 && (product.reviewsCount ?? 0) > 0 && (
          <div className="mt-2 mb-1 select-none">
            <span className="inline-flex items-center gap-1 bg-[var(--gold)]/10 border border-[var(--gold)]/30 text-[var(--gold)] text-[8.5px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full shadow-sm">
              <Award size={10} className="text-[var(--gold)]" /> {t("pdp.topRatedBadge", "Top Rated Choice")}
            </span>
          </div>
        )}

        <h1 className="font-serif text-3xl md:text-4xl font-normal text-[var(--text)] mt-1.5 leading-tight">{localizeText(product, language, "title", product.title)}</h1>

        <button
          type="button"
          onClick={handleScrollToReviews}
          className="flex items-center gap-2 mt-3 cursor-pointer group/rating text-left active:scale-95 transition-transform"
          title={t("pdp.reviewsLinkTitle", "Click to view verified patron reviews")}
        >
          <div className="flex gap-0.5 text-xs text-[var(--gold)]">
            {avgRating !== null && reviewsCount > 0 && renderStarRating(avgRating)}
          </div>
          <span className="font-sans text-xs text-[var(--text)] font-semibold mt-0.5 group-hover/rating:text-[var(--gold)] transition-colors">
            {avgRating === null || reviewsCount === 0
              ? t("pdp.noReviewsYet", "No reviews yet — be the first to review")
              : <>{avgRating.toFixed(1)} <span className="text-[var(--muted)] font-normal group-hover/rating:underline">{t("pdp.verifiedReviews", "({count} verified reviews)").replace("{count}", String(reviewsCount))}</span></>}
          </span>
        </button>
      </div>

      {/* Pricing — re-keyed on value change so the fade animation replays. */}
      <div className="border-t border-b border-[var(--border)] py-4 flex items-baseline gap-4 select-none">
        <span
          key={finalPriceWithAddons}
          className="text-2xl md:text-3xl font-semibold text-[var(--text)] font-serif animate-fadein tracking-tight inline-block"
        >
          {currency}{finalPriceWithAddons.toLocaleString()}
        </span>

        {hasDiscount && currentOldPrice && (
          <div key={`old-${currentOldPrice}`} className="flex items-baseline gap-2 animate-fadein">
            <span className="text-base text-[var(--muted)] line-through font-light">
              {currency}{currentOldPrice.toLocaleString()}
            </span>
            <span className="text-xs text-red-600 font-bold tracking-wide bg-red-500/10 px-2.5 py-0.5 rounded-full border border-red-500/20">
              {t("pdp.offBadge", "−{percent}% OFF").replace("{percent}", String(discountPct))}
            </span>
          </div>
        )}
      </div>

      {/* BNPL / EMI widget */}
      {isAnyBnplActive && (
        <div className="p-3.5 bg-[var(--card-bg)]/60 border border-[var(--border)] rounded-xl text-left font-sans select-none animate-fadein">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold)] animate-pulse" />
              <p className="text-[10px] uppercase tracking-wider text-[var(--muted)] font-semibold">
                {!hasKlarna && !hasAfterpay && hasEmi ? t("pdp.emiBankActive", "Official Bank EMI Active") : t("pdp.emiBnplActive", "Flexible Installments Active")}
              </p>
            </div>
            
            <button 
              type="button" 
              onClick={() => {
                setActiveBnplTab(bnplButtonInfo.tab);
                setBnplModalOpen(true);
              }}
              className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--text)] hover:text-[var(--gold)] flex items-center gap-1.5 transition-all hover:scale-105 cursor-pointer bg-[var(--bg)]/80 px-3 py-1.5 rounded-xl border border-[var(--gold)]/40 shadow-sm"
            >
              {bnplButtonInfo.label}
            </button>
          </div>
          
          <button 
            type="button"
            onClick={() => {
              setActiveBnplTab(bnplButtonInfo.tab);
              setBnplModalOpen(true);
            }}
            className="text-[8.5px] text-[var(--gold)] font-semibold uppercase tracking-widest block mt-2 hover:underline transition-all cursor-pointer text-left"
          >
            {!hasKlarna && !hasAfterpay && hasEmi
              ? t("pdp.emiDetailsLink", "View supported bank list & monthly EMI breakdown ➔")
              : t("pdp.bnplDetailsLink", "Check split payment eligibility & compare plans ➔")}
          </button>
        </div>
      )}

      {/* Live viewers + recent demand */}
      <div className="flex flex-col gap-2.5 p-4 border border-[var(--border)] rounded-xl font-sans text-xs text-[var(--muted)] bg-[var(--card-bg)] select-none">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-ping shrink-0" />
            <Eye size={15} className="text-[var(--gold)] shrink-0" />
            
            <div className="flex items-center gap-1.5 font-sans">
              <span
                key={viewers}
                className="font-bold text-[var(--text)] text-xs inline-block animate-fadein font-mono"
              >
                {viewers}
              </span>
              <span className="text-[11px] text-[var(--text)] font-medium whitespace-nowrap">{t("pdp.customersViewing", "customers viewing right now")}</span>
            </div>

            {viewerDelta !== 0 && (
              <span className={`text-[8px] font-bold font-mono px-1.5 py-0.5 rounded-full animate-bounce shrink-0 ${
                viewerDelta > 0 ? "text-green-600 bg-green-500/10 border border-green-500/20" : "text-amber-500 bg-amber-500/10 border border-amber-500/20"
              }`}>
                {viewerDelta > 0 ? t("pdp.joinedDelta", "+1 joined") : t("pdp.leftDelta", "-1 left")}
              </span>
            )}
          </div>

          <span className="text-[7.5px] uppercase tracking-widest text-[var(--gold)] font-bold bg-[var(--gold)]/10 px-2.5 py-0.5 rounded-full border border-[var(--gold)]/20 font-mono">
            {t("pdp.realtimeLive", "Realtime Live")}
          </span>
        </div>

        {displaySoldCount > 0 && (
          <div className="p-3.5 bg-[var(--gold)]/5 border border-[var(--gold)]/30 rounded-2xl space-y-2.5 font-sans select-none my-1 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Flame size={15} className="text-amber-500 animate-pulse shrink-0" />
                
                <div className="flex items-center gap-1.5 font-serif text-[10.5px] sm:text-[11px] font-bold text-[var(--text)] whitespace-nowrap min-w-0">
                  <span key={displaySoldCount} className={`inline-block font-mono font-bold transition-transform ${
                    soldIncremented ? "scale-125 text-amber-600 animate-bounce" : "scale-100"
                  }`}>
                    {displaySoldCount}
                  </span>
                  <span className="truncate">{t("pdp.piecesReserved", "pieces reserved in last 24h")}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {soldIncremented ? (
                  <span className="text-[7.5px] font-extrabold font-mono text-green-600 bg-green-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse border border-green-500/20 whitespace-nowrap">
                    {t("pdp.reservedDelta", "+1 Reserved!")}
                  </span>
                ) : (
                  <span className="text-[8px] uppercase tracking-wider font-extrabold text-green-600 bg-green-500/10 px-2.5 py-0.5 rounded-full border border-green-500/20 whitespace-nowrap">
                    {t("pdp.verifiedPopular", "Verified Popular")}
                  </span>
                )}
              </div>
            </div>

            {/* Progress bar clamps between 45–96% so it never looks empty
                or fully sold even at the extremes of the ratio. */}
            {(() => {
              const totalEstimate = displaySoldCount + (currentStock || 10);
              const reservationProgress = totalEstimate > 0 
                ? Math.min(96, Math.max(45, Math.round((displaySoldCount / totalEstimate) * 100))) 
                : 78;

              return (
                <div className="space-y-1 pt-0.5">
                  <div className="flex justify-between text-[8px] uppercase tracking-widest text-[var(--muted)] font-bold">
                    <span>{t("pdp.batchReservation", "Today's Batch Reservation")}</span>
                    <span className="text-amber-600 font-bold">{t("pdp.percentClaimed", "{percent}% Claimed").replace("{percent}", String(reservationProgress))}</span>
                  </div>
                  <div className="w-full h-1.5 bg-[var(--border)]/60 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${reservationProgress}%` }}
                      className="h-full bg-gradient-to-r from-[var(--gold)] via-amber-500 to-red-500 rounded-full transition-all duration-1000 ease-out"
                    />
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        <div className="flex items-center gap-2 text-[var(--gold)] font-semibold border-t border-[var(--border)]/40 pt-2 mt-1">
          <span>
            {t("pdp.availableStockLabel", "Available Stock:")} {currentStock === null ? t("pdp.stockOnRequest", "confirmed with our concierge at checkout") : currentStock > 0 ? t("pdp.unitsLeft", "{count} units left").replace("{count}", String(currentStock)) : t("product.out_of_stock", "Out of Stock")}
          </span>
        </div>
      </div>

      {/* Color swatches (only shown when there's more than one variant). */}
      {safeVariants.length > 1 && (
        <div>
          <span className="text-xs text-[var(--muted)] uppercase tracking-wider block mb-2">
            {t("pdp.colorLabel", "Color:")} <b className="text-[var(--text)]">{activeVariant.color}</b>
          </span>
          <div className="flex gap-2">
            {safeVariants.map((v, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setSelectedVariantIndex(i)}
                className={`relative w-9 h-9 rounded-full border p-0.5 overflow-hidden transition-all ${
                  i === selectedVariantIndex ? "border-[var(--gold)] scale-105" : "border-[var(--border)]"
                }`}
              >
                <Image src={v.image} alt={v.color} fill sizes="36px" className="object-cover rounded-full block" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Specs (attributes) OR size buttons, whichever this product uses. */}
      {((product.attributes && product.attributes.length > 0) || (product.sizes && product.sizes.length > 0) || Boolean(product.sizeChartTemplateId)) && (
        <div className="space-y-4">
          {/* The sizing guide button only appears if a template was assigned
              to this product in admin. */}
          {Boolean(product.sizeChartTemplateId) && (
            <div className="flex justify-end my-1">
              <button
                type="button"
                onClick={() => setSizeChartOpen(true)}
                className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[var(--gold)] hover:underline cursor-pointer font-bold bg-[var(--gold)]/10 px-3 py-1.5 rounded-xl border border-[var(--gold)]/30 active:scale-95 transition-all"
              >
                <Ruler size={13} className="text-[var(--gold)]" /> {t("pdp.sizingGuideBtn", "Sizing Guide & AI Fit")}
              </button>
            </div>
          )}

          {product.attributes && product.attributes.length > 0 ? (
            product.attributes.map((attr) => (
              <div key={attr.name} className="space-y-1.5 text-left">
                <span className="text-xs text-[var(--muted)] uppercase tracking-wider block">
                  {attr.name}: <b className="text-[var(--text)] font-semibold">{selectedSpecs[attr.name] || attr.values[0]}</b>
                </span>
                <div className="flex gap-2 flex-wrap">
                  {attr.values.map((val) => {
                    const isSelected = (selectedSpecs[attr.name] || attr.values[0]) === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setSelectedSpecs((prev) => ({ ...prev, [attr.name]: val }))}
                        className={`min-w-11 px-3.5 h-10 border text-[10px] font-bold uppercase tracking-wider flex items-center justify-center transition-all cursor-pointer rounded-lg ${
                          isSelected
                            ? "border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)] font-black shadow-sm"
                            : "border-[var(--border)] text-[var(--text)]/80 hover:border-gray-400 bg-[var(--card-bg)]"
                        }`}
                      >
                        {val}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          ) : product.sizes && product.sizes.length > 0 ? (
            <div className="space-y-1.5 text-left">
              <span className="text-xs text-[var(--muted)] uppercase tracking-wider block">
                {t("pdp.sizeLabel", "Size:")} <b className="text-[var(--text)] font-semibold">{selectedSize}</b>
              </span>
              <div className="flex gap-2.5 flex-wrap">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`min-w-11 px-2.5 h-11 border text-[10px] font-bold uppercase tracking-wider flex items-center justify-center transition-all cursor-pointer rounded-lg ${
                      sz === selectedSize
                        ? "border-[var(--gold)] text-[var(--gold)] font-black bg-[var(--gold)]/10"
                        : "border-[var(--border)] text-[var(--text)] hover:border-gray-400 bg-[var(--card-bg)]"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Low-stock alert. Colour escalates to red when only 1-2 units remain. */}
      {currentStock !== null && currentStock > 0 && currentStock <= 5 && (
        <div
          className={`p-3.5 border rounded-2xl text-left flex flex-col gap-2.5 transition-all duration-300 font-sans my-1 shadow-sm select-none ${
            currentStock <= 2
              ? "bg-red-500/10 border-red-500/40 animate-pulse"
              : "bg-amber-500/10 border-amber-500/30"
          }`}
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Flame
                size={16}
                className={currentStock <= 2 ? "text-red-500 animate-bounce shrink-0" : "text-amber-500 animate-pulse shrink-0"}
              />
              <div className="flex flex-col text-left">
                <span
                  className={`text-[9.5px] uppercase tracking-widest font-black ${
                    currentStock <= 2 ? "text-red-500" : "text-amber-600"
                  }`}
                >
                  {currentStock <= 2 ? t("pdp.criticalStockAlert", "Critical Stock Alert") : t("pdp.lowStockWarning", "Low Stock Warning")}
                </span>
                <p className="text-[11px] text-[var(--text)] font-medium leading-relaxed mt-0.5">
                  {t("pdp.lowStockPrefix", "Only")} <strong className={`font-bold ${currentStock <= 2 ? "text-red-500 underline" : "text-amber-600"}`}>
                    {currentStock} {currentStock === 1 ? t("pdp.pieceSingular", "piece") : t("pdp.piecePlural", "pieces")}
                  </strong> {t("pdp.lowStockSuffix", "remaining in this exact selection.")}
                </p>
              </div>
            </div>

            <span
              className={`text-[8px] uppercase tracking-wider font-extrabold px-2.5 py-0.5 rounded-full shrink-0 border ${
                currentStock <= 2
                  ? "bg-red-500/15 text-red-500 border-red-500/30"
                  : "bg-amber-500/15 text-amber-600 border-amber-500/30"
              }`}
            >
              {currentStock <= 2 ? t("pdp.almostSoldOut", "Almost Sold Out") : t("pdp.sellingFast", "Selling Fast")}
            </span>
          </div>
        </div>
      )}

      {/* Personalization: gift wrap + monogram */}
      {(product.giftWrapAllowed !== false || product.monogramAllowed !== false) && (
        <div className="p-4 border border-[var(--border)] rounded-xl bg-[var(--card-bg)]/30 text-left flex flex-col gap-4 font-sans select-none mb-2">
          <div className="border-b border-[var(--border)]/40 pb-2 flex items-center gap-1.5 text-[var(--gold)] font-bold text-xs uppercase tracking-wider">
            <Sparkles size={14} />
            <span>{t("pdp.personalizationTitle", "Atelier Personalization")}</span>
          </div>

          {product.giftWrapAllowed !== false && (
            <div className="space-y-3.5">
              <label className="flex items-start gap-3 cursor-pointer text-xs group select-none">
                <input
                  type="checkbox"
                  checked={giftWrap}
                  onChange={(e) => {
                    setGiftWrap(e.target.checked);
                    // Unchecking clears the dependent ribbon/note fields.
                    if (!e.target.checked) {
                      setGiftNote("");
                      setGiftRibbonColor("gold");
                    }
                  }}
                  className="accent-[var(--gold)] w-4 h-4 cursor-pointer mt-0.5"
                />
                <div className="flex-1 text-left">
                  <span className="font-semibold text-[var(--text)] uppercase tracking-wide text-[10px] block">
                    {t("pdp.giftWrapTitle", "Complimentary Signature Gift Wrap")}
                  </span>
                  <span className="text-[10px] text-[var(--muted)] font-light leading-relaxed">
                    {t("pdp.giftWrapDesc", "Hand-wrapped in a luxury box with silk ribbon & custom printed card.")}
                  </span>
                </div>
              </label>

              {giftWrap && (
                <div className="pl-7 animate-fadein space-y-4 text-left font-sans">
                  <div>
                    <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1.5">
                      {t("pdp.ribbonStepTitle", "1. Select Silk Ribbon Color")}
                    </label>
                    <div className="flex gap-2 flex-wrap">
                      {RIBBON_OPTIONS.map((ribbon) => (
                        <button
                          key={ribbon.id}
                          type="button"
                          onClick={() => setGiftRibbonColor(ribbon.id as "gold" | "red" | "navy" | "emerald")}
                          className={`px-2.5 py-1.5 rounded-xl border text-[8.5px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                            giftRibbonColor === ribbon.id
                              ? "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)] shadow-sm"
                              : "border-[var(--border)] text-[var(--muted)] hover:border-gray-400 bg-[var(--bg)]/50"
                          }`}
                        >
                          <span className={`w-2.5 h-2.5 rounded-full ${ribbon.bg} shrink-0 border border-white/20`} />
                          <span>{ribbonLabel(ribbon.label, ribbon.id)}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold">
                        {t("pdp.cardMessageStepTitle", "2. Custom Printed Card Message")}
                      </label>
                      <span className="text-[8px] font-mono text-[var(--gold)] font-bold">{giftNote.length}/120</span>
                    </div>
                    <textarea
                      maxLength={120}
                      rows={2}
                      value={giftNote}
                      onChange={(e) => setGiftNote(e.target.value)}
                      placeholder={t("pdp.giftNotePlaceholder", "Write a message to be printed on gift card...")}
                      className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-light focus:outline-none focus:border-[var(--gold)] resize-none"
                    />
                  </div>

                  {/* Live preview of the printed card */}
                  <div className="p-4 bg-[var(--card-bg)] border border-[var(--gold)]/40 rounded-2xl space-y-2 shadow-inner text-center relative overflow-hidden">
                    <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-2 text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold">
                      <span>{t("pdp.giftCardPreviewTitle", "{brand} Atelier Gift Card").replace("{brand}", storeName)}</span>
                      <span className="flex items-center gap-1 font-mono">
                        <span className={`w-2 h-2 rounded-full ${RIBBON_OPTIONS.find(r => r.id === giftRibbonColor)?.bg}`} />
                        {ribbonLabel(RIBBON_OPTIONS.find(r => r.id === giftRibbonColor)?.label || "Ribbon", giftRibbonColor)} {t("pdp.ribbonSuffix", "Ribbon")}
                      </span>
                    </div>

                    <div className="py-2.5 px-3 bg-[var(--bg)]/80 rounded-xl border border-[var(--border)]/30 min-h-[55px] flex items-center justify-center">
                      <p
                        style={{ fontFamily: "'Brush Script MT', 'Great Vibes', cursive" }}
                        className="text-sm md:text-base text-[var(--text)] italic leading-relaxed"
                      >
                        {giftNote.trim() ? `"${giftNote}"` : `"${t("pdp.giftNotePreview", "Your custom printed gift note will appear here in elegant script typography...")}"`}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Monogram panel */}
          {product.monogramAllowed !== false && (
            <div className={`animate-fadein ${product.giftWrapAllowed !== false ? "border-t border-[var(--border)]/40 pt-3.5" : ""}`}>
              <label className="flex items-start gap-3 cursor-pointer text-xs group select-none">
                <input
                  type="checkbox"
                  checked={monogramEnabled}
                  onChange={(e) => {
                    setMonogramEnabled(e.target.checked);
                    if (!e.target.checked) setMonogramText("");
                  }}
                  className="accent-[var(--gold)] w-4 h-4 cursor-pointer mt-0.5"
                />
                <div className="flex-1 text-left">
                  <div className="flex justify-between items-baseline">
                    <span className="font-semibold text-[var(--text)] uppercase tracking-wide text-[10px]">
                      {t("pdp.monogramTitle", "Signature Atelier Monogramming")}
                    </span>
                    <span className="text-[10px] text-[var(--gold)] font-bold font-serif">+{currency}{dynamicMonogramFee.toFixed(2)}</span>
                  </div>
                  <span className="text-[10px] text-[var(--muted)] font-light leading-relaxed block">
                    {t("pdp.monogramDesc", "Custom foil stamping or deep leather debossing with custom typography.")}
                  </span>
                </div>
              </label>

              {monogramEnabled && (
                <div className="pl-7 animate-fadein mt-3.5 space-y-3.5 text-left font-sans">
                  <div>
                    <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                      {t("pdp.monogramStep1", "1. Enter Name or Initials (Max 12 chars)")}
                    </label>
                    <input
                      type="text"
                      maxLength={12}
                      value={monogramText}
                      onFocus={() => setIsMonogramFocused(true)}
                      onChange={(e) => setMonogramText(e.target.value)}
                      placeholder="MARCOUREL"
                      className="w-full max-w-[240px] bg-[var(--bg)] border border-[var(--border)] rounded px-3 py-1.5 text-xs text-[var(--text)] font-semibold text-center focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                      style={{ ...getFontStyle(monogramFont) }}
                    />
                  </div>

                  <div>
                    <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1.5">
                      {t("pdp.monogramStep2", "2. Choose Typography Style")}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-w-sm">
                      {[
                        { id: "serif", label: t("pdp.fontSerif", "Serif"), sample: "Aa" },
                        { id: "script", label: t("pdp.fontScript", "Script"), sample: "Aa" },
                        { id: "block", label: t("pdp.fontBlock", "Block"), sample: "AA" },
                        { id: "gothic", label: t("pdp.fontMono", "Mono"), sample: "A1" },
                      ].map((font) => (
                        <button
                          key={font.id}
                          type="button"
                          onClick={() => setMonogramFont(font.id as "serif" | "script" | "block" | "gothic")}
                          className={`py-1.5 px-2 rounded border text-[9px] font-bold flex items-center justify-between transition-all cursor-pointer ${
                            monogramFont === font.id
                              ? "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)] shadow-sm"
                              : "border-[var(--border)] text-[var(--muted)] hover:border-gray-400 bg-[var(--bg)]/50"
                          }`}
                        >
                          <span>{font.label}</span>
                          <span className="text-xs font-semibold" style={{ ...getFontStyle(font.id) }}>{font.sample}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1.5">
                      {t("pdp.monogramStep3", "3. Choose Foil / Deboss Finish")}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-w-sm">
                      {[
                        { id: "gold", label: t("pdp.foilGold", "24k Gold"), color: "bg-[var(--gold)]" },
                        { id: "silver", label: t("pdp.foilSilver", "Silver"), color: "bg-slate-300" },
                        { id: "rosegold", label: t("pdp.foilRoseGold", "Rose Gold"), color: "bg-rose-300" },
                        { id: "deboss", label: t("pdp.foilDeboss", "Blind Deboss"), color: "bg-stone-800" },
                      ].map((foil) => (
                        <button
                          key={foil.id}
                          type="button"
                          onClick={() => setMonogramFoil(foil.id as "gold" | "silver" | "rosegold" | "deboss")}
                          className={`py-1.5 px-2 rounded border text-[8.5px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                            monogramFoil === foil.id
                              ? "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)] shadow-sm"
                              : "border-[var(--border)] text-[var(--muted)] hover:border-gray-400 bg-[var(--bg)]/50"
                          }`}
                        >
                          <span className={`w-2.5 h-2.5 rounded-full ${foil.color} shrink-0 border border-black/20`} />
                          <span className="truncate">{foil.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Made-to-Measure — only rendered when the product opts in. */}
      {product.mtmAllowed === true && (
        <AtelierMadeToMeasure
          product={product}
          onMtmChange={(active, specsLabel, premiumPrice) => {
            setMtmActive(active);
            setMtmSpecs(specsLabel);
            setMtmPremium(premiumPrice);
          }}
        />
      )}

      {/* Primary CTA — out of stock swaps to a waitlist button. */}
      <div ref={mainBuySectionRef} className="flex flex-col gap-3">
        {currentStock === 0 ? (
          <button
            type="button"
            onClick={() => setWaitlistOpen(true)}
            className="w-full py-3.5 bg-[var(--gold)] text-black font-sans text-xs font-bold tracking-[0.22em] uppercase transition-all duration-300 rounded-xl cursor-pointer"
          >
            {t("pdp.waitlistCta", "Notify Me When Available")}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={handleBuyNow}
              className="w-full py-3.5 bg-[var(--gold)] border border-[var(--gold)] hover:bg-black hover:text-[var(--gold)] text-black font-sans text-xs font-bold tracking-[0.22em] uppercase transition-all duration-300 rounded-xl cursor-pointer"
            >
              {t("product.buy_now", "Buy It Now")}
            </button>
            <button
              type="button"
              onClick={handleAddToCart}
              className="w-full py-3.5 bg-transparent border border-[var(--border)] hover:border-[var(--gold)] hover:text-[var(--gold)] text-[var(--text)] font-sans text-xs font-bold tracking-[0.22em] uppercase transition-all duration-300 rounded-xl cursor-pointer"
            >
              {added ? t("pdp.addedToBag", "✓ Added to Bag") : t("product.add_to_bag", "Add to Shopping Bag")}
            </button>
          </>
        )}

        <div className="flex items-center justify-center gap-6 mt-3 font-sans select-none">
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--text)] hover:text-[var(--gold)] transition-colors cursor-pointer"
          >
            <Heart size={14} fill={isWishlisted ? GOLD : "none"} color={isWishlisted ? GOLD : "currentColor"} />
            {isWishlisted ? t("pdp.inWishlist", "In Wishlist") : t("pdp.addToWishlistBtn", "Add To Wishlist")}
          </button>
          <span className="text-[var(--border)]">|</span>
          <button
            type="button"
            onClick={() => setShareModalOpen(true)}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--text)] hover:text-[var(--gold)] transition-colors cursor-pointer"
          >
            <Share2 size={14} className="text-[var(--gold)]" /> {t("pdp.shareBtn", "Share")}
          </button>
        </div>
      </div>

      {/* Delivery countdown + manual area check */}
      <div className="p-4 border border-[var(--border)] rounded-2xl bg-[var(--card-bg)]/40 text-left flex flex-col gap-3 font-sans select-none my-2 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[var(--gold)] font-bold text-xs uppercase tracking-wider">
            <Truck size={14} />
            <span>{t("pdp.shippingTitle", "Express Concierge Shipping")}</span>
          </div>
          <span className="text-[8px] font-mono text-[var(--gold)] font-bold bg-[var(--gold)]/10 px-2 py-0.5 rounded-full uppercase">
            {t("pdp.cutoffLabel", "Cutoff: {time}").replace("{time}", storeSettings?.deliveryCutoffHour ? `${storeSettings.deliveryCutoffHour}:00` : "17:00")}
          </span>
        </div>

        <p className="text-xs text-[var(--muted)] font-light leading-relaxed">
          {t("pdp.orderWithinPrefix", "Order within")} <strong className="text-[var(--text)] font-semibold">{deliveryCountdown.hours}h {deliveryCountdown.minutes}m {deliveryCountdown.seconds}s</strong> {t("pdp.dispatchConnector", "for dispatch")} <strong className="text-[var(--gold)] uppercase font-bold">{dispatchText === "today" ? t("pdp.dispatchToday", "today") : dispatchText === "tomorrow" ? t("pdp.dispatchTomorrow", "tomorrow") : t("pdp.dispatchOn", "on {day}").replace("{day}", dispatchText)}</strong>.
        </p>

        <div className="border-t border-[var(--border)]/40 pt-2 space-y-2">
          <div className="flex justify-between items-baseline">
            <span className="text-[10px] text-[var(--muted)] uppercase tracking-widest block font-medium">{t("pdp.estimatedArrival", "Estimated Arrival")}</span>
            <span className="text-xs text-[var(--text)] font-semibold font-serif">{estimatedDeliveryDates}</span>
          </div>

          <form onSubmit={handleZipCheck} className="pt-1">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={zipCodeInput}
                onChange={(e) => setZipCodeInput(e.target.value)}
                placeholder={t("pdp.zipPlaceholder", "ENTER CITY OR ZIPCODE...")}
                className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-[9px] text-[var(--text)] uppercase tracking-wider focus:outline-none focus:border-[var(--gold)] font-mono"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] text-[8.5px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer shrink-0"
              >
                {t("pdp.checkSpeed", "Check Speed")}
              </button>
            </div>

            {zipCheckResult && (
              <p className="text-[9.5px] text-[var(--gold)] font-mono font-bold mt-2 bg-[var(--gold)]/10 p-2 rounded-lg border border-[var(--gold)]/20 animate-fadein">
                {zipCheckResult}
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Bundle builder — only when a duo/trio discount is configured. */}
      {product.bundleConfig && (product.bundleConfig.duoDiscount > 0 || product.bundleConfig.trioDiscount > 0) && (
        <BundleBuilder
          product={product}
          selectedVariantIndex={selectedVariantIndex}
          selectedSize={selectedSize}
          getDynamicPrice={getDynamicPrice}
          addToCart={addToCart}
          setCartOpen={setCartOpen}
        />
      )}

      {/* Private services — consultation booking + in-store stock check. */}
      {product.privateServicesEnabled !== false && (
        <div className="p-6 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl text-left font-sans">
          <div className="flex items-center gap-2 text-[var(--gold)] font-bold text-xs uppercase tracking-wider mb-2">
            <Sparkles size={14} />
            <span>{t("pdp.privateServicesTitle", "{brand} Private Services").replace("{brand}", storeSettings?.storeName || "Store")}</span>
          </div>
          <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed mb-4">
            {t("pdp.privateServicesDesc", "Schedule a private video consultation or inspect stock across our physical ateliers.")}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setConsultationOpen(true)}
              className="py-2.5 px-4 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[9px] font-bold uppercase tracking-widest text-[var(--text)] rounded-xl flex items-center justify-center gap-2 hover:bg-[var(--gold)]/10 transition-all cursor-pointer"
            >
              <Calendar size={13} className="text-[var(--gold)]" /> {t("pdp.bookConsultation", "Book Consultation")}
            </button>
            <button
              type="button"
              onClick={() => setStoreCheckOpen(true)}
              className="py-2.5 px-4 border border-[var(--border)] hover:border-gray-400 text-[9px] font-bold uppercase tracking-widest text-[var(--text)] rounded-xl flex items-center justify-center gap-2 hover:bg-[var(--bg)] transition-all cursor-pointer"
            >
              <MapPin size={13} className="text-[var(--gold)]" /> {t("pdp.checkStoreStock", "Check Store Stock")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
