"use client";

import dynamic from "next/dynamic";
import { Minus, Plus, Sparkles, CheckCircle2 } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { localizeRichDetailBlocks, localizeProductTabs } from "@/lib/richBlockTranslations";
import { localizeText } from "@/lib/i18n-content";
import type { Product, ProductQuestion, ProductReview, RichDetailBlock } from "@/types/ecommerce";
import SmartImage from "@/components/ui/SmartImage";

const ProductReviews = dynamic(() => import("@/components/ProductReviews").then((m) => m.ProductReviews), { ssr: false });
const ProductQA = dynamic(() => import("@/components/ProductQA").then((m) => m.ProductQA), { ssr: false });

interface SpecsAccordionsProps {
  product: Product;
  expandedTabIndices: Record<number, boolean>;
  toggleTabIndex: (idx: number) => void;
  qaCount: number;
  reviewsCount: number;
  initialReviews: ProductReview[];
  initialQuestions: ProductQuestion[];
}

export function SpecsAccordions({ product, expandedTabIndices, toggleTabIndex, qaCount, reviewsCount, initialReviews, initialQuestions }: SpecsAccordionsProps) {
  const { t, language } = useTranslation();

    interface AccordionTabItem {
      id: string;
      title: string;
      customContent?: string;
    }

    const defaultTabs: AccordionTabItem[] = [
      { id: "specs", title: t("pdp.tabSpecs", "Product Specifications & Details") },
      { id: "reviews", title: t("pdp.tabReviews", "Client Reviews ({count})").replace("{count}", String(reviewsCount)) },
      { id: "qa", title: t("pdp.tabQA", "Questions & Answers ({count})").replace("{count}", String(qaCount)) },
    ];

    let allAccordionTabs: AccordionTabItem[] = [...defaultTabs];

    // Custom/dynamic tabs resolve per language; structure and order mirror the base product.
    const localizedTabs = localizeProductTabs(product, language, product.tabs);
    if (localizedTabs.length > 0) {
      const customMapped: AccordionTabItem[] = localizedTabs
        .filter((t) => t.title && t.content && t.content !== "rich_blocks_placeholder")
        .map((t, i) => ({
          id: `custom-tab-${i}`,
          title: t.title,
          customContent: t.content,
        }));
      allAccordionTabs = [...defaultTabs, ...customMapped];
    }

    return (
      <div className="border border-[var(--border)] bg-[var(--card-bg)]/40 p-5 rounded-3xl select-none font-sans space-y-4 text-left shadow-sm">
        {allAccordionTabs.map((tab, idx) => {
          const isOpen = expandedTabIndices[idx] || false;

          return (
            <div 
              key={tab.id || idx} 
              data-accordion-id={tab.id === "reviews" ? "reviews" : undefined}
              className="border-b border-[var(--border)]/60 last:border-b-0 pb-4 last:pb-0"
            >
              <button
                type="button"
                onClick={() => toggleTabIndex(idx)}
                className="w-full flex justify-between items-center text-xs uppercase tracking-wider text-[var(--text)] font-semibold text-left cursor-pointer hover:text-[var(--gold)] transition-colors py-1"
              >
                <span>{tab.title}</span>
                {isOpen ? <Minus size={14} className="text-[var(--gold)]" /> : <Plus size={14} />}
              </button>

              {isOpen && (
                <div className="mt-4 text-left font-sans animate-fadein">
                  {/* Specifications */}
                  {tab.id === "specs" && (
                    <div className="space-y-4">
                      {product.details && (
                        <p className="text-xs text-[var(--muted)] leading-relaxed font-light">
                          {localizeText(product, language, "details", product.details)}
                        </p>
                      )}

                      {/* Premium specs layout blocks resolve per language; media URLs stay shared. */}
                      {(() => {
                        const specsBlocks = localizeRichDetailBlocks(product, language, product.richDetails);
                        return specsBlocks && specsBlocks.length > 0 && (
                        <div className="space-y-3.5 my-3">
                          {specsBlocks.map((block: RichDetailBlock, bIdx: number) => {
                            if (block.type === "title") {
                              return (
                                <h4 key={bIdx} className="font-serif text-xs font-bold text-[var(--text)] uppercase tracking-wider border-b border-[var(--border)]/40 pb-1 mt-3">
                                  {block.content}
                                </h4>
                              );
                            }
                            if (block.type === "paragraph") {
                              return (
                                <p key={bIdx} className="text-xs text-[var(--muted)] leading-relaxed font-light">
                                  {block.content}
                                </p>
                              );
                            }
                            if (block.type === "bullet") {
                              return (
                                <div key={bIdx} className="my-2 p-3 bg-[var(--bg)]/40 rounded-xl border border-[var(--border)]/40">
                                  <ul className="space-y-1.5 text-xs text-[var(--text)]">
                                    {block.bullets?.map((bItem: string, bLineIdx: number) => (
                                      <li key={bLineIdx} className="flex items-start gap-2 leading-relaxed font-light">
                                        <CheckCircle2 size={13} className="text-[var(--gold)] shrink-0 mt-0.5" />
                                        <span>{bItem}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              );
                            }
                            if (block.type === "warning") {
                              return (
                                <div key={bIdx} className="p-3 bg-amber-500/10 border-l-2 border-amber-500 text-amber-700 dark:text-amber-400 rounded-r-xl text-xs leading-relaxed font-medium my-2">
                                  ⚠️ {block.content}
                                </div>
                              );
                            }
                            if (block.type === "image") {
                              return (
                                <div key={bIdx} className="relative aspect-[16/9] w-full max-w-sm rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] my-3 shadow-sm">
                                  <SmartImage src={block.content} alt={t("pdp.specImageAlt", "Specification Detail")} sizes="(max-width: 640px) 100vw, 384px" className="object-cover" />
                                </div>
                              );
                            }
                            if (block.type === "video" && block.content) {
                              const cleanUrl = block.content.trim();
                              const isDirectFile = /\.(mp4|webm|mov)(\?.*)?$/i.test(cleanUrl) || cleanUrl.includes("supabase.co/storage");
                              const ytMatch = cleanUrl.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/ ]{11})/i);
                              const ytShortsMatch = cleanUrl.match(/youtube\.com\/shorts\/([^"&?\/ ]{11})/i);
                              const ytId = ytShortsMatch ? ytShortsMatch[1] : (ytMatch ? ytMatch[1] : null);
                              const vimeoMatch = cleanUrl.match(/vimeo\.com\/(?:.*\/)?([0-9]+)/i);

                              return (
                                <div key={bIdx} className="relative w-full max-w-lg aspect-video rounded-2xl overflow-hidden border border-[var(--border)] bg-black my-4 shadow-md">
                                  {isDirectFile ? (
                                    <video
                                      src={cleanUrl}
                                      controls
                                      playsInline
                                      loop
                                      className="w-full h-full object-cover"
                                    />
                                  ) : ytId ? (
                                    <iframe
                                      src={`https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1`}
                                      className="w-full h-full border-0"
                                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                      allowFullScreen
                                      title={t("pdp.videoTitle", "Product Video")}
                                    />
                                  ) : vimeoMatch && vimeoMatch[1] ? (
                                    <iframe
                                      src={`https://player.vimeo.com/video/${vimeoMatch[1]}`}
                                      className="w-full h-full border-0"
                                      allow="autoplay; fullscreen; picture-in-picture"
                                      allowFullScreen
                                      title={t("pdp.videoTitle", "Product Video")}
                                    />
                                  ) : (
                                    <video src={cleanUrl} controls playsInline className="w-full h-full object-cover" />
                                  )}
                                </div>
                              );
                            }
                            return null;
                          })}
                        </div>
                        );
                      })()}

                      {product.care && (
                        <div className="mt-4 p-4 bg-[var(--card-bg)] border border-[var(--gold)]/30 rounded-2xl space-y-1.5 text-left font-sans shadow-sm">
                          <span className="text-[8.5px] uppercase tracking-widest text-[var(--gold)] font-bold block flex items-center gap-1.5">
                            <Sparkles size={11} /> {t("pdp.careTitle", "Artisanal Care & Maintenance")}
                          </span>
                          <p className="text-xs text-[var(--muted)] leading-relaxed font-light italic">
                            &ldquo;{localizeText(product, language, "care", product.care)}&rdquo;
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Reviews (initial 5 passed from the server for instant paint) */}
                  {tab.id === "reviews" && (
                    <ProductReviews 
                      productId={product.id} 
                      initialRating={product.rating} 
                      initialReviewsCount={product.reviewsCount}
                      initialReviews={initialReviews}
                    />
                  )}

                  {/* Q&A (initial 5 passed from the server) */}
                  {tab.id === "qa" && (
                    <ProductQA 
                      productId={product.id} 
                      initialQuestions={initialQuestions}
                    />
                  )}

                  {/* Admin-defined custom tabs render as pre-formatted text. */}
                  {tab.customContent && (
                    <p className="text-xs text-[var(--muted)] leading-relaxed font-light whitespace-pre-line">
                      {tab.customContent}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
}
