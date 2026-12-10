"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { KineticTitle } from "@/components/KineticTitle";
import { useTranslation } from "@/context/LanguageContext";
import type { MutableRefObject } from "react";
import type { Product } from "@/types/ecommerce";

interface PdpRelatedCarouselProps {
  relatedProducts: Product[];
  scrollRef: MutableRefObject<HTMLDivElement | null>;
}

export function PdpRelatedCarousel({ relatedProducts, scrollRef }: PdpRelatedCarouselProps) {
  const { t } = useTranslation();

  return (
    <>
        {/* Related products carousel */}
        <div className="border-t border-[var(--border)] mt-20 pt-16 font-sans select-none">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 gap-4">
            <div className="text-left">
              <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-2 font-bold">
                {t("pdp.recTagline", "Curated Recommendations")}
              </span>
              {/* Kinetic recommendation heading */}
              <KineticTitle
                text={t("pdp.youMayAlsoLike", "You May Also Like")}
                as="h2"
                className="text-2xl md:text-3xl font-normal font-serif text-[var(--text)] tracking-wide"
              />
              <div className="w-10 h-0.5 bg-[var(--gold)] mt-3" />
            </div>

            {/* Scroll controls — hidden when there's only one item */}
            {relatedProducts.length > 1 && (
              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (scrollRef.current) {
                      const { scrollLeft, clientWidth } = scrollRef.current;
                      scrollRef.current.scrollTo({
                        left: scrollLeft - clientWidth * 0.75,
                        behavior: "smooth",
                      });
                      if (typeof window !== "undefined" && "vibrate" in navigator) {
                        try { navigator.vibrate(15); } catch (_e) {}
                      }
                    }
                  }}
                  className="border border-[var(--border)] hover:border-[var(--gold)] hover:text-[var(--gold)] text-[var(--text)] w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-95 bg-[var(--card-bg)] shadow-sm"
                  aria-label={t("pdp.scrollLeftAria", "Scroll left")}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (scrollRef.current) {
                      const { scrollLeft, clientWidth } = scrollRef.current;
                      scrollRef.current.scrollTo({
                        left: scrollLeft + clientWidth * 0.75,
                        behavior: "smooth",
                      });
                      if (typeof window !== "undefined" && "vibrate" in navigator) {
                        try { navigator.vibrate(15); } catch (_e) {}
                      }
                    }
                  }}
                  className="border border-[var(--border)] hover:border-[var(--gold)] hover:text-[var(--gold)] text-[var(--text)] w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-95 bg-[var(--card-bg)] shadow-sm"
                  aria-label={t("pdp.scrollRightAria", "Scroll right")}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>

          <div
            ref={scrollRef}
            className="flex overflow-x-auto scroll-smooth gap-4 md:gap-6 pb-6 no-scrollbar snap-x snap-mandatory px-1"
          >
            {relatedProducts.map((p) => (
              <div key={p.id} className="min-w-[240px] sm:min-w-[280px] md:min-w-[320px] snap-start shrink-0">
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </div>
    </>
  );
}
