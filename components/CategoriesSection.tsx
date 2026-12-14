// components/CategoriesSection.tsx
"use client";

import React, { useState, useRef, useMemo, useCallback, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles, FolderOpen } from "lucide-react";
import type {StoreSettings,  Product } from "@/types/ecommerce";
import { CurtainReveal } from "@/components/CurtainReveal";
import { KineticTitle } from "@/components/KineticTitle";
import { useTranslation } from "@/context/LanguageContext";
import { localizeText } from "@/lib/i18n-content";

interface CategoryCustomOverride {
  categoryName: string;
  customTitle?: string;
  customSubtitle?: string;
  customBadge?: string;
  customImage?: string;
}

interface CategoryCardItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  countIndex: string;
  image: string;
  link: string;
  isSubCategory: boolean;
  subCount?: number;
  parentName?: string;
  rawMainName: string;
}

interface CategoriesSectionProps {
  products?: Product[];
  storeSettings?: StoreSettings | null;
  title?: string;
  subtitle?: string;
}

export function CategoriesSection({
  products = [],
  storeSettings,
  title,
  subtitle,
}: CategoriesSectionProps) {
  const { t, language } = useTranslation();
  const sectionTitle = title || t("home.categoriesTitle", "Curated Categories");
  const sectionSubtitle = subtitle || t("home.categoriesSubtitle", "Lifestyle & Collections");
  const masterpieceLabel = t("home.masterpiece", "Masterpiece");
  const masterpiecesLabel = t("home.masterpieces", "Masterpieces");
  const masterpieceCountLabel = useCallback(
    (count: number) => `${count} ${count === 1 ? masterpieceLabel : masterpiecesLabel}`,
    [masterpieceLabel, masterpiecesLabel]
  );

  const [selectedCategoryTab, setSelectedCategoryTab] = useState<string>("All");
  const [categoryScrollProgress, setCategoryScrollProgress] = useState<number>(0);
  const [hasOverflow, setHasOverflow] = useState<boolean>(false);

  // Mouse drag-to-scroll interaction states
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const startXRef = useRef<number>(0);
  const scrollLeftRef = useRef<number>(0);
  const categoryScrollRef = useRef<HTMLDivElement | null>(null);

  // Trigger subtle haptic feedback on supported mobile devices
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  // Parse category taxonomy from catalog and merge store settings overrides
  const { mainCategoriesMap, mainCategoryNames, customOverridesMap } = useMemo(() => {
    const catMap = new Map<
      string,
      {
        mainName: string;
        totalCount: number;
        coverImage: string;
        subCategories: {
          subName: string;
          fullPath: string;
          count: number;
          coverImage: string;
        }[];
      }
    >();

    const overridesMap = new Map<string, CategoryCustomOverride>();
    const rawCategoryConfig = storeSettings?.categoryCustomConfig;
    if (rawCategoryConfig) {
      try {
        const parsed = typeof rawCategoryConfig === "string" ? JSON.parse(rawCategoryConfig) : rawCategoryConfig;
        if (Array.isArray(parsed)) {
          parsed.forEach((item: CategoryCustomOverride) => {
            if (item.categoryName) {
              overridesMap.set(item.categoryName.trim().toLowerCase(), item);
            }
          });
        }
      } catch {}
    }

    products.forEach((p) => {
      const rawCat = (p.category || "General").trim();
      const parts = rawCat.split(/[\/➔]/).map((s) => s.trim()).filter(Boolean);

      const mainName = parts[0] || "General";
      const subName = parts.length > 1 ? parts[1] : null;

      if (!catMap.has(mainName)) {
        catMap.set(mainName, {
          mainName,
          totalCount: 0,
          coverImage: p.image,
          subCategories: [],
        });
      }

      const mainData = catMap.get(mainName)!;
      mainData.totalCount += 1;
      if (!mainData.coverImage && p.image) {
        mainData.coverImage = p.image;
      }

      if (subName) {
        const existingSub = mainData.subCategories.find((s) => s.subName.toLowerCase() === subName.toLowerCase());
        if (existingSub) {
          existingSub.count += 1;
          if (!existingSub.coverImage && p.image) {
            existingSub.coverImage = p.image;
          }
        } else {
          mainData.subCategories.push({
            subName,
            fullPath: `${mainName} / ${subName}`,
            count: 1,
            coverImage: p.image,
          });
        }
      }
    });

    return {
      mainCategoriesMap: catMap,
      mainCategoryNames: Array.from(catMap.keys()),
      customOverridesMap: overridesMap,
    };
  }, [products, storeSettings?.categoryCustomConfig]);

  // Per-language custom display titles delivered through the categoryConfig
  // translations model: a JSON array of { categoryName, customTitle } entries
  // keyed case-insensitively by the same lookup keys as the English overrides.
  const localizedCategoryTitles = useMemo<Map<string, string>>(() => {
    const map = new Map<string, string>();
    const raw = localizeText(storeSettings, language, "categoryCustomConfig", "");
    if (!raw) return map;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (
            item &&
            typeof item === "object" &&
            typeof (item as { categoryName?: unknown }).categoryName === "string" &&
            typeof (item as { customTitle?: unknown }).customTitle === "string"
          ) {
            const key = ((item as { categoryName: string }).categoryName || "").trim().toLowerCase();
            const value = ((item as { customTitle: string }).customTitle || "").trim();
            if (key && value) map.set(key, value);
          }
        }
      }
    } catch {
      return map;
    }
    return map;
  }, [storeSettings, language]);

  // Construct card payload based on active filter tab
  const displayCategoryCards = useMemo<CategoryCardItem[]>(() => {
    if (selectedCategoryTab === "All") {
      return Array.from(mainCategoriesMap.values()).map((main, idx) => {
        const override = customOverridesMap.get(main.mainName.trim().toLowerCase());

        return {
          id: `main-${main.mainName}`,
          title: localizedCategoryTitles.get(main.mainName.trim().toLowerCase()) || override?.customTitle || main.mainName,
          subtitle: override?.customSubtitle || masterpieceCountLabel(main.totalCount),
          badge: override?.customBadge || (main.subCategories.length > 0 ? t("home.subCategoriesBadge", "Sub-Categories") : t("home.mainCollectionBadge", "Main Collection")),
          countIndex: String(idx + 1).padStart(2, "0"),
          image: override?.customImage || main.coverImage,
          link: `/shop?category=${encodeURIComponent(main.mainName)}`,
          isSubCategory: false,
          subCount: main.subCategories.length,
          rawMainName: main.mainName,
        };
      });
    }

    const selectedMainData = mainCategoriesMap.get(selectedCategoryTab);
    if (selectedMainData && selectedMainData.subCategories.length > 0) {
      return selectedMainData.subCategories.map((sub, idx) => {
        const subKey = `${selectedMainData.mainName} / ${sub.subName}`.trim().toLowerCase();
        const override = customOverridesMap.get(subKey);

        return {
          id: `sub-${selectedMainData.mainName}-${sub.subName}`,
          title: localizedCategoryTitles.get(subKey) || override?.customTitle || sub.subName,
          subtitle: override?.customSubtitle || masterpieceCountLabel(sub.count),
          badge: override?.customBadge || t("home.collectionOf", "{name} Collection").replace("{name}", selectedMainData.mainName),
          countIndex: String(idx + 1).padStart(2, "0"),
          image: override?.customImage || sub.coverImage,
          link: `/shop?category=${encodeURIComponent(`${selectedMainData.mainName} / ${sub.subName}`)}`,
          isSubCategory: true,
          subCount: 0,
          parentName: selectedMainData.mainName,
          rawMainName: selectedMainData.mainName,
        };
      });
    } else if (selectedMainData) {
      const override = customOverridesMap.get(selectedMainData.mainName.trim().toLowerCase());
      return [
        {
          id: `main-${selectedMainData.mainName}`,
          title: localizedCategoryTitles.get(selectedMainData.mainName.trim().toLowerCase()) || override?.customTitle || selectedMainData.mainName,
          subtitle: override?.customSubtitle || masterpieceCountLabel(selectedMainData.totalCount),
          badge: override?.customBadge || t("home.mainCollectionBadge", "Main Collection"),
          countIndex: "01",
          image: override?.customImage || selectedMainData.coverImage,
          link: `/shop?category=${encodeURIComponent(selectedMainData.mainName)}`,
          isSubCategory: false,
          subCount: 0,
          rawMainName: selectedMainData.mainName,
        },
      ];
    }

    return [];
  }, [selectedCategoryTab, mainCategoriesMap, customOverridesMap, localizedCategoryTitles, t, masterpieceCountLabel]);

  // Synchronize scroll progress bar with RAF
  const handleScroll = useCallback(() => {
    if (!categoryScrollRef.current) return;
    requestAnimationFrame(() => {
      const el = categoryScrollRef.current;
      if (!el) return;
      const { scrollLeft, scrollWidth, clientWidth } = el;
      const maxScroll = scrollWidth - clientWidth;
      if (maxScroll > 0) {
        setCategoryScrollProgress(Math.min(100, Math.max(0, (scrollLeft / maxScroll) * 100)));
      }
    });
  }, []);

  const scrollByDirection = (dir: "left" | "right") => {
    if (!categoryScrollRef.current) return;
    triggerHaptic();
    const { scrollLeft, clientWidth } = categoryScrollRef.current;
    categoryScrollRef.current.scrollTo({
      left: dir === "left" ? scrollLeft - clientWidth * 0.75 : scrollLeft + clientWidth * 0.75,
      behavior: "smooth",
    });
  };

  const selectCategoryTab = useCallback((tab: string) => {
    triggerHaptic();
    setSelectedCategoryTab(tab);
    setCategoryScrollProgress(0);
  }, [triggerHaptic]);

  // Mouse drag event listeners for desktop track scrolling
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!categoryScrollRef.current) return;
    setIsMouseDown(true);
    setHasMoved(false);
    startXRef.current = e.pageX - categoryScrollRef.current.offsetLeft;
    scrollLeftRef.current = categoryScrollRef.current.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isMouseDown || !categoryScrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - categoryScrollRef.current.offsetLeft;
    const walk = (x - startXRef.current) * 1.4;
    if (Math.abs(walk) > 6) {
      setHasMoved(true);
    }
    categoryScrollRef.current.scrollLeft = scrollLeftRef.current - walk;
  };

  const handleMouseUpOrLeave = () => {
    setIsMouseDown(false);
  };

  // The gold progress bar only makes sense when the track can actually scroll.
  useEffect(() => {
    const checkOverflow = () => {
      const el = categoryScrollRef.current;
      if (el) setHasOverflow(el.scrollWidth > el.clientWidth + 1);
    };
    checkOverflow();
    window.addEventListener("resize", checkOverflow);
    return () => window.removeEventListener("resize", checkOverflow);
  }, [displayCategoryCards.length]);

  // Accessible keyboard arrow navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollByDirection("left");
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollByDirection("right");
    }
  };

  if (displayCategoryCards.length === 0) return null;

  return (
    <section className={`pt-16 pb-8 w-full max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16 select-none font-sans text-left animate-fadein`}>
      {/* Header with Title and Scroll Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-6 gap-4">
        <div>
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-2 font-bold flex items-center gap-1.5">
            <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
            {sectionSubtitle}
          </span>
          <KineticTitle
            text={sectionTitle}
            as="h2"
            className="text-2xl md:text-3xl font-normal font-serif text-[var(--text)] tracking-wide"
          />
          <div className="luxe-hairline w-12 mt-3" />
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => scrollByDirection("left")}
            className="border border-[var(--border)] hover:border-[var(--gold)] hover:text-[var(--gold)] text-[var(--text)] w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-95 bg-[var(--card-bg)] shadow-sm"
            aria-label={t("home.scrollLeftAria", "Scroll categories left")}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => scrollByDirection("right")}
            className="border border-[var(--border)] hover:border-[var(--gold)] hover:text-[var(--gold)] text-[var(--text)] w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-95 bg-[var(--card-bg)] shadow-sm"
            aria-label={t("home.scrollRightAria", "Scroll categories right")}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="relative w-full mb-6">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 text-left px-1">
          <button
            type="button"
            onClick={() => selectCategoryTab("All")}
            aria-pressed={selectedCategoryTab === "All"}
            className={`px-4 py-2 text-[9.5px] uppercase tracking-widest font-bold rounded-full border transition-all cursor-pointer whitespace-nowrap active:scale-95 shadow-sm ${
              selectedCategoryTab === "All"
                ? "border-[var(--gold)] bg-[var(--gold)] text-black font-black scale-105"
                : "border-[var(--border)] text-[var(--text)]/70 hover:border-[var(--gold)] hover:text-[var(--gold)] bg-[var(--card-bg)]"
            }`}
          >
            {t("home.allMainCategories", "All Main Categories")} ({mainCategoryNames.length})
          </button>

          {mainCategoryNames.map((mainName) => {
            const mainData = mainCategoriesMap.get(mainName);
            const subCount = mainData?.subCategories.length || 0;

            return (
              <button
                key={mainName}
                type="button"
                onClick={() => selectCategoryTab(mainName)}
                aria-pressed={selectedCategoryTab === mainName}
                className={`px-4 py-2 text-[9.5px] uppercase tracking-widest font-bold rounded-full border transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 active:scale-95 shadow-sm ${
                  selectedCategoryTab === mainName
                    ? "border-[var(--gold)] bg-[var(--gold)] text-black font-black scale-105"
                    : "border-[var(--border)] text-[var(--text)]/70 hover:border-[var(--gold)] hover:text-[var(--gold)] bg-[var(--card-bg)]"
                }`}
              >
                <span>{mainName}</span>
                {subCount > 0 && (
                  <span
                    className={`px-1.5 py-[3px] rounded-full text-[8px] font-mono ${
                      selectedCategoryTab === mainName
                        ? "bg-black/20 text-black font-bold"
                        : "bg-[var(--gold)]/10 text-[var(--gold)]"
                    }`}
                  >
                    {subCount} {t("home.subcategoriesShort", "subs")}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Carousel Track with Drag and Staggered Upward Reveal */}
      <div
        tabIndex={0}
        ref={categoryScrollRef}
        onScroll={handleScroll}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        onKeyDown={handleKeyDown}
        role="region"
        aria-label={t("home.carouselAria", "Curated categories carousel track")}
        className={`flex overflow-x-auto scroll-smooth gap-4 md:gap-6 pb-6 no-scrollbar snap-x snap-mandatory px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/50 rounded-3xl ${
          isMouseDown ? "cursor-grabbing select-none" : "cursor-grab"
        }`}
      >
        {displayCategoryCards.map((cat, idx) => (
          <div
            key={cat.id}
            className="min-w-[250px] sm:min-w-[280px] md:min-w-[320px] snap-start shrink-0"
          >
            <Link
              href={cat.link}
              onClick={(e) => {
                if (hasMoved) {
                  e.preventDefault();
                  e.stopPropagation();
                } else {
                  triggerHaptic();
                }
              }}
              draggable={false}
              className="group relative aspect-[3/4] rounded-3xl overflow-hidden border border-[var(--border)] hover:border-[var(--gold)]/70 transition-all duration-500 shadow-md block bg-[var(--card-bg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
            >
              {/* Staggered bottom-to-top luxury reveal */}
              <CurtainReveal
                direction="up"
                delay={(idx % 4) * 0.12}
                className="absolute inset-0 w-full h-full"
              >
                {cat.image ? (
                  <Image
                    src={cat.image}
                    alt={cat.title}
                    fill
                    draggable={false}
                    sizes="(max-width: 640px) 250px, (max-width: 1024px) 280px, 320px"
                    className="object-cover group-hover:scale-105 transition-transform duration-[1500ms]"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="w-full h-full bg-gradient-to-br from-[var(--card-bg)] via-[var(--border)]/30 to-[var(--gold)]/10 group-hover:scale-105 transition-transform duration-[1500ms]"
                  />
                )}
              </CurtainReveal>

              {/* Information Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent flex flex-col justify-between p-6 pointer-events-none z-10">
                <div className="flex justify-between items-start">
                  <span className="text-[8px] uppercase tracking-widest font-extrabold text-[var(--gold)] bg-black/70 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 shadow-sm">
                    {cat.badge}
                  </span>
                  <span className="text-[var(--gold)] font-serif text-4xl font-black opacity-30 select-none">
                    {cat.countIndex}
                  </span>
                </div>

                <div className="text-left space-y-2">
                  <span className="text-[8.5px] tracking-[0.25em] text-[var(--gold)] uppercase font-bold block">
                    {cat.subtitle}
                  </span>
                  <h3 className="font-serif text-xl md:text-2xl text-white font-semibold leading-tight drop-shadow-md">
                    {cat.title}
                  </h3>

                  <div className="pt-2 flex items-center justify-between gap-2 border-t border-white/15">
                    {!cat.isSubCategory && typeof cat.subCount === "number" && cat.subCount > 0 ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          triggerHaptic();
                          setSelectedCategoryTab(cat.rawMainName);
                        }}
                        className="pointer-events-auto inline-flex items-center gap-1.5 text-[9.5px] uppercase tracking-wider text-[var(--gold)] font-bold hover:text-white transition-colors cursor-pointer"
                      >
                        <FolderOpen size={12} /> {t("home.subCategoriesExplore", "Explore {count} Sub-Categories ➔").replace("{count}", String(cat.subCount))}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-white/90 group-hover:text-[var(--gold)] font-bold transition-colors">
                        {t("home.shopCollectionCard", "Shop Collection")} <ArrowRight size={11} />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      {/* Smooth Gold Progress Indicator (hidden when the track cannot scroll) */}
      {hasOverflow && (
        <div className="w-full max-w-xs mx-auto h-1.5 bg-[var(--border)]/60 rounded-full overflow-hidden mt-1 shadow-inner">
          <div
            style={{ width: `${categoryScrollProgress}%` }}
            className="h-full bg-gradient-to-r from-[var(--gold)] to-amber-500 rounded-full transition-all duration-150 ease-out shadow-[0_0_8px_var(--gold-glow-strong)]"
          />
        </div>
      )}
    </section>
  );
}

export default CategoriesSection;
