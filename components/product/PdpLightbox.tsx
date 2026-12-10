"use client";

// Lightbox — rendered into document.body via portal so it can escape
// any stacking context created by parent transforms.
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useTranslation } from "@/context/LanguageContext";
import type { Product } from "@/types/ecommerce";
import type { PricingModel } from "@/hooks/product/useProductPricing";
import type { GalleryModel } from "@/hooks/product/useProductGallery";

interface PdpLightboxProps {
  product: Product;
  pricing: PricingModel;
  gallery: GalleryModel;
}

export function PdpLightbox({ product, pricing, gallery }: PdpLightboxProps) {
  const { t } = useTranslation();
  const { lightboxOpen, setLightboxOpen, activeVariantImages, selectedImageIndex, setSelectedImageIndex, handleNextImage, handlePrevImage } = gallery;
  const { activeVariant } = pricing;

  if (!lightboxOpen || typeof document === "undefined") return null;

  return createPortal(
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 bg-black/95 backdrop-blur-xl z-[99999] flex flex-col items-center justify-between p-4 sm:p-8 animate-fadein select-none font-sans"
        >
          <div className="w-full flex justify-between items-center text-white z-50">
            <span className="text-[9px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold">
              {t("pdp.lightboxHeader", "Atelier Gallery · {current} of {total} ({color})").replace("{current}", String(selectedImageIndex + 1)).replace("{total}", String(activeVariantImages.length)).replace("{color}", activeVariant.color)}
            </span>

            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="text-white hover:text-[var(--gold)] bg-white/10 hover:bg-white/20 p-2.5 rounded-full backdrop-blur-md transition-all cursor-pointer"
              aria-label={t("pdp.closeLightboxAria", "Close Lightbox")}
            >
              <X size={20} />
            </button>
          </div>

          {/* stopPropagation prevents inner clicks from closing the lightbox */}
          <div 
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl h-[70vh] sm:h-[75vh] flex items-center justify-center my-auto"
          >
            {activeVariantImages.length > 1 && (
              <button
                type="button"
                onClick={handlePrevImage}
                className="absolute left-2 sm:left-4 z-50 p-3 rounded-full bg-black/60 hover:bg-[var(--gold)] text-white hover:text-black border border-white/20 backdrop-blur-md transition-all cursor-pointer active:scale-95 shadow-xl"
              >
                <ChevronLeft size={20} />
              </button>
            )}

            <div className="relative w-full h-full max-w-4xl mx-auto">
              <Image
                src={activeVariantImages[selectedImageIndex] || activeVariant.image}
                alt={product.title}
                fill
                sizes="100vw"
                className="object-contain"
                priority
              />
            </div>

            {activeVariantImages.length > 1 && (
              <button
                type="button"
                onClick={handleNextImage}
                className="absolute right-2 sm:right-4 z-50 p-3 rounded-full bg-black/60 hover:bg-[var(--gold)] text-white hover:text-black border border-white/20 backdrop-blur-md transition-all cursor-pointer active:scale-95 shadow-xl"
              >
                <ChevronRight size={20} />
              </button>
            )}
          </div>

          {activeVariantImages.length > 1 && (
            <div onClick={(e) => e.stopPropagation()} className="flex gap-2.5 overflow-x-auto no-scrollbar py-2 z-50">
              {activeVariantImages.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative w-12 h-16 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    idx === selectedImageIndex ? "border-[var(--gold)] scale-110 shadow-lg" : "border-white/20 opacity-50 hover:opacity-100"
                  }`}
                >
                  <Image src={imgUrl} alt={t("pdp.angleAlt", "Angle {index}").replace("{index}", String(idx + 1))} fill sizes="48px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>,
    document.body
  );
}
