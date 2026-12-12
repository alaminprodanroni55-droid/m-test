"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, RotateCw, Sparkles } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { getDynamicFontSize, getDynamicMonogramStyle, getFoilStyle, getFontStyle } from "@/lib/productPresentation";
import type { Dispatch, SetStateAction } from "react";
import type { Product } from "@/types/ecommerce";
import type { SelectionModel } from "@/hooks/product/useProductSelection";
import type { PricingModel } from "@/hooks/product/useProductPricing";
import type { GalleryModel } from "@/hooks/product/useProductGallery";

interface PdpGalleryStageProps {
  product: Product;
  currency: string;
  setIs360Open: Dispatch<SetStateAction<boolean>>;
  sel: SelectionModel;
  pricing: PricingModel;
  gallery: GalleryModel;
}

export function PdpGalleryStage({ product, currency, setIs360Open, sel, pricing, gallery }: PdpGalleryStageProps) {
  const { t } = useTranslation();
  const { monogramEnabled, monogramText, monogramFont, monogramFoil } = sel;
  const { currentOldPrice, currentPrice, discountPct, hasDiscount } = pricing;
  const { activeImageToRender, activeVariantImages, currentDisplayImage, dynamicZoomBadge, handleArTrigger, handleGalleryTouchEnd, handleGalleryTouchMove, handleGalleryTouchStart, handleImageContainerClick, handleMouseMove, handleNextImage, handlePrevImage, handleThumbnailClick, isCurrentHighRes, isZoomed, setIsZoomed, pinchActive, selectedImageIndex, zoomFactor, zoomStyle } = gallery;

  return (
            <div className="w-full space-y-4">
              <div
                onMouseEnter={() => setIsZoomed(true)}
                onMouseLeave={() => setIsZoomed(false)}
                onMouseMove={handleMouseMove}
                onTouchStart={handleGalleryTouchStart}
                onTouchMove={handleGalleryTouchMove}
                onTouchEnd={handleGalleryTouchEnd}
                onClick={handleImageContainerClick}
                className="relative aspect-[3/4] overflow-hidden border border-[var(--border)] rounded-3xl bg-[var(--card-bg)] cursor-zoom-in group select-none shadow-sm touch-none"
              >
                {/* Discount badge */}
                {hasDiscount && currentOldPrice && (
                  <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 z-10 flex flex-col gap-1 items-start pointer-events-none">
                    <span className="bg-[var(--gold)] text-black text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-2 sm:px-2.5 py-0.5 sm:py-1 rounded shadow-md flex items-center gap-1">
                      {t("pdp.offBadge", "−{percent}% OFF").replace("{percent}", String(discountPct))}
                    </span>
                    <span className="bg-black/75 backdrop-blur-md text-[var(--gold)] text-[7.5px] sm:text-[8.5px] font-mono font-bold px-1.5 sm:px-2 py-0.5 rounded border border-[var(--gold)]/30 shadow-sm">
                      {t("pdp.saveBadge", "Save {amount}").replace("{amount}", currency + (currentOldPrice - currentPrice).toLocaleString())}
                    </span>
                  </div>
                )}

                {/* Zoom indicator */}
                <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-10 pointer-events-none">
                  {isZoomed ? (
                    <span className="bg-black/85 backdrop-blur-md border border-[var(--gold)]/60 text-[var(--gold)] text-[8px] sm:text-[8.5px] font-mono font-bold px-2.5 sm:px-3 py-1 rounded-full shadow-xl flex items-center gap-1.5 animate-fadein">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-ping" />
                      <span>{dynamicZoomBadge} {isCurrentHighRes ? t("pdp.ultraHd", "4K Ultra-HD") : t("pdp.magnified", "Magnified")}</span>
                    </span>
                  ) : (
                    <div className="bg-black/60 backdrop-blur-md border border-white/20 text-white/90 text-[7.5px] sm:text-[8px] uppercase tracking-widest font-bold px-2.5 py-1 rounded-full opacity-80 group-hover:opacity-0 transition-opacity duration-300 flex items-center gap-1 shadow-sm">
                      <Maximize2 size={10} className="text-[var(--gold)]" /> {t("pdp.pinchZoom", "Pinch / Zoom")}
                    </div>
                  )}
                </div>

                {/* Image counter */}
                {activeVariantImages.length > 1 && (
                  <div className="absolute bottom-3.5 right-3.5 sm:bottom-4 sm:right-4 z-10 pointer-events-none">
                    <span className="bg-black/80 backdrop-blur-md border border-[var(--gold)]/40 text-[var(--gold)] text-[8px] sm:text-[8.5px] font-mono font-bold px-2.5 py-1 rounded-full shadow-lg flex items-center gap-1">
                      <span>{selectedImageIndex + 1}</span>
                      <span className="opacity-60">/</span>
                      <span>{activeVariantImages.length}</span>
                    </span>
                  </div>
                )}

                {/* Prev/next arrows — only visible on desktop hover */}
                {activeVariantImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevImage}
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/60 hover:bg-[var(--gold)] text-white hover:text-black border border-white/20 backdrop-blur-md flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 cursor-pointer shadow-lg active:scale-90"
                      aria-label={t("pdp.prevAngleAria", "Previous image angle")}
                    >
                      <ChevronLeft size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={handleNextImage}
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/60 hover:bg-[var(--gold)] text-white hover:text-black border border-white/20 backdrop-blur-md flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 cursor-pointer shadow-lg active:scale-90"
                      aria-label={t("pdp.nextAngleAria", "Next image angle")}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </>
                )}

                {/* Main image. Transform is applied inline for smooth
                    cursor-tracking zoom (transition disabled mid-pinch). */}
                <Image
                  key={activeImageToRender}
                  src={activeImageToRender}
                  alt={`${product.title} - View ${selectedImageIndex + 1}`}
                  fill
                  priority
                  quality={95}
                  sizes="(max-width: 768px) 100vw, 50vw"
                  style={{
                    transformOrigin: zoomStyle.transformOrigin,
                    transform: isZoomed ? `scale(${zoomFactor})` : "scale(1)",
                    transition: pinchActive ? "none" : "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
                    willChange: "transform",
                  }}
                  className="object-cover pointer-events-none select-none"
                />

                {/* Live monogram overlay while typing */}
                {monogramEnabled && monogramText.trim() && (
                  <div
                    style={getDynamicMonogramStyle(product)}
                    className="absolute z-20 pointer-events-none select-none text-center transition-all duration-300 animate-fadein"
                  >
                    <span
                      style={{
                        ...getFoilStyle(monogramFoil),
                        ...getFontStyle(monogramFont),
                        display: "block",
                        whiteSpace: "nowrap",
                        fontSize: getDynamicFontSize(monogramText),
                      }}
                    >
                      {monogramFont === "script" ? monogramText : monogramText.toUpperCase()}
                    </span>
                  </div>
                )}

                {/* 360° / AR quick-launch buttons */}
                <div className="absolute bottom-4 left-4 z-10 flex gap-2">
                  {product.threeSixtyEnabled === true && (
                    <button 
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setIs360Open(true); }}
                      className="bg-black/60 hover:bg-[var(--gold)] text-white hover:text-black backdrop-blur-md border border-white/20 px-3 h-9 rounded-full flex items-center gap-1.5 cursor-pointer font-sans text-[9px] font-bold uppercase tracking-widest transition-all shadow-md active:scale-95"
                    >
                      <RotateCw size={11} className="animate-spin [animation-duration:8s]" /> {t("pdp.view360", "360° View")}
                    </button>
                  )}
                  
                  {(product.arGltfUrl || product.arUsdzUrl) && product.arEnabled !== false && (
                    <button 
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleArTrigger(); }}
                      className="bg-black/60 hover:bg-[var(--gold)] text-white hover:text-black backdrop-blur-md border border-white/20 px-3 h-9 rounded-full flex items-center gap-1.5 cursor-pointer font-sans text-[9px] font-bold uppercase tracking-widest transition-all shadow-md active:scale-95"
                    >
                      <Sparkles size={11} className="text-[var(--gold)]" /> {t("pdp.viewAr", "View in AR")}
                    </button>
                  )}
                </div>
              </div>

              {/* Thumbnail strip — only shown when there's more than one angle */}
              {activeVariantImages.length > 1 && (
                <div className="space-y-1.5 text-left pt-2">
                  <div className="flex justify-between items-center px-1">
                    <span className="text-[8.5px] uppercase tracking-widest text-[var(--gold)] font-bold block">
                      {t("pdp.galleryTitle", "Product Gallery ({count} Views)").replace("{count}", String(activeVariantImages.length))}
                    </span>
                    <span className="text-[8px] text-[var(--muted)] font-mono">
                      {t("pdp.galleryHint", "Tap to switch view / color")}
                    </span>
                  </div>

                  <div className="flex gap-2.5 overflow-x-auto no-scrollbar py-1 px-1">
                    {activeVariantImages.map((imgUrl, imgIdx) => (
                      <button
                        key={imgIdx}
                        type="button"
                        onClick={() => handleThumbnailClick(imgUrl, imgIdx)}
                        className={`relative w-14 h-16 sm:w-16 sm:h-20 rounded-2xl overflow-hidden cursor-pointer border-2 transition-all duration-300 shrink-0 bg-[var(--card-bg)] shadow-sm ${
                          imgIdx === selectedImageIndex || imgUrl === currentDisplayImage
                            ? "border-[var(--gold)] shadow-[0_0_12px_var(--gold-glow-strong)] scale-105"
                            : "border-[var(--border)] opacity-60 hover:opacity-100"
                        }`}
                      >
                        <Image
                          src={imgUrl}
                          alt={`${product.title} view ${imgIdx + 1}`}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
  );
}
