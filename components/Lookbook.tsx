// components/Lookbook.tsx
"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { X, ArrowRight, ShoppingBag, Sparkles, Check, AlertCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";
import { localizeText } from "@/lib/i18n-content";
import type { Product, Variant } from "@/types/ecommerce";
import { findMatchingSKU } from "@/lib/cartCalculations";
import { DEMO_LOOKBOOK } from "@/lib/demoData";
import { CurtainReveal } from "@/components/CurtainReveal";
import { KineticTitle } from "@/components/KineticTitle";

export interface LookbookItem {
  id: string;
  title: string;
  description: string;
  image: string;
  category: string;
  productIds: number[];
  designerNote?: string;
}

interface LookbookProps {
  title?: string;
  subtitle?: string;
  initialLooks?: LookbookItem[];
}

export function Lookbook({
  title,
  subtitle,
  initialLooks,
}: LookbookProps) {
  const { products, storeSettings } = useProducts();
  const { addToCart, setCartOpen } = useCart();
  const { showToast } = useFeedback();
  const { t, language } = useTranslation();

  const productTitle = (p: Product) => localizeText(p, language, "title", p.title);

  // Resolves each look's display texts (title, description, designer note)
  // from the look row's translations override, falling back to the base
  // admin/editorial text.
  const localizeLook = (look: LookbookItem): LookbookItem => ({
    ...look,
    title: localizeText(look, language, "title", look.title),
    description: localizeText(look, language, "description", look.description),
    designerNote: localizeText(look, language, "designerNote", look.designerNote || ""),
  });

  const brandName = storeSettings?.storeName || "Maison";
  const configuredTitle = title || storeSettings?.lookbookTitle;
  const displayTitle = configuredTitle
    ? configuredTitle
    : t("home.lookbook.title", "The {brand} Lookbook").replace("{brand}", brandName);
  const displaySubtitle =
    subtitle || storeSettings?.lookbookSubtitle
      ? subtitle || storeSettings?.lookbookSubtitle
      : t("home.lookbook.subtitle", "Curated Styling Editorials");
  const currency = storeSettings?.currencySymbol || "$";

  const [isClient, setIsClient] = useState(false);

  // Initialize lookbook collection from props or local storage cache
  const [looks, setLooks] = useState<LookbookItem[]>(() => {
    if (initialLooks && initialLooks.length > 0) return initialLooks;
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("maison_cached_looks");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        } catch (e) {
          console.warn("[Lookbook] Failed to parse cached lookbook data:", e);
        }
      }
    }
    return DEMO_LOOKBOOK as LookbookItem[];
  });

  const [isLoading, setIsLoading] = useState<boolean>(() => {
    if (initialLooks && initialLooks.length > 0) return false;
    if (typeof window !== "undefined" && localStorage.getItem("maison_cached_looks")) return false;
    return true;
  });

  const [selectedLook, setSelectedLook] = useState<LookbookItem | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const localizedSelectedLook = selectedLook ? localizeLook(selectedLook) : null;

  // Selection states per product in lookbook modal
  const [lookItemVariants, setLookItemVariants] = useState<Record<number, number>>({});
  const [lookItemSizes, setLookItemSizes] = useState<Record<number, string>>({});
  const [addedMap, setAddedMap] = useState<Record<number, boolean>>({});

  // Horizontal scroll tracking and mouse drag states
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const startXRef = useRef<number>(0);
  const scrollLeftRef = useRef<number>(0);

  // Mobile haptic vibration feedback
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  }, []);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Keyboard accessibility: ESC to dismiss modal
  useEffect(() => {
    if (!selectedLook) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedLook(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedLook]);

  // Sync with initial looks props
  useEffect(() => {
    if (initialLooks && initialLooks.length > 0) {
      setLooks(initialLooks);
      if (typeof window !== "undefined") {
        localStorage.setItem("maison_cached_looks", JSON.stringify(initialLooks));
      }
      setIsLoading(false);
    }
  }, [initialLooks]);

  // Fetch live lookbook catalog from API; skipped when the server already
  // handed us fresh looks via initialLooks (avoids the fetch waterfall).
  useEffect(() => {
    if (initialLooks && initialLooks.length > 0) return;
    const fetchLookbooks = async () => {
      try {
        const res = await fetch("/api/lookbook");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setLooks(data);
            if (typeof window !== "undefined") {
              localStorage.setItem("maison_cached_looks", JSON.stringify(data));
            }
          }
        }
      } catch (err) {
        console.error("Failed to load lookbooks:", err);
      } finally {
        setIsLoading(false);
      }
    };

    void fetchLookbooks();
  }, [initialLooks]);

  // Filter out deleted or inactive catalog products
  const getLookProducts = useCallback(
    (look: LookbookItem): Product[] => {
      return (look.productIds || [])
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => p !== undefined);
    },
    [products]
  );

  const categories = useMemo(() => {
    return ["All", ...Array.from(new Set(looks.map((l) => l.category)))];
  }, [looks]);

  const filteredLooks = useMemo(() => {
    return activeCategory === "All" ? looks : looks.filter((l) => l.category === activeCategory);
  }, [looks, activeCategory]);

  // Calculate real-time scroll progress bar
  const handleScrollUpdate = useCallback(() => {
    if (!scrollContainerRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
    const maxScroll = scrollWidth - clientWidth;
    if (maxScroll > 0) {
      const current = Math.min(100, Math.max(0, (scrollLeft / maxScroll) * 100));
      setScrollProgress(current);
    }
  }, []);

  // Smooth scroll buttons by direction
  const scrollByDirection = (dir: "left" | "right") => {
    if (!scrollContainerRef.current) return;
    triggerHaptic();
    const { scrollLeft, clientWidth } = scrollContainerRef.current;
    const scrollAmount = clientWidth * 0.75;
    scrollContainerRef.current.scrollTo({
      left: dir === "left" ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
      behavior: "smooth",
    });
  };

  // Mouse drag handlers for desktop smooth dragging
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!scrollContainerRef.current) return;
    setIsMouseDown(true);
    setHasMoved(false);
    startXRef.current = e.pageX - scrollContainerRef.current.offsetLeft;
    scrollLeftRef.current = scrollContainerRef.current.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isMouseDown || !scrollContainerRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startXRef.current) * 1.4;
    if (Math.abs(walk) > 6) {
      setHasMoved(true);
    }
    scrollContainerRef.current.scrollLeft = scrollLeftRef.current - walk;
  };

  const handleMouseUpOrLeave = () => {
    setIsMouseDown(false);
  };

  // Resolves accurate price, SKU match, and available stock for a product
  const resolveItemData = useCallback(
    (product: Product, varIdx: number, sizeVal: string) => {
      const variants = product.variants && product.variants.length > 0
        ? product.variants
        : [{ color: "Default", image: product.image, price: product.price, stock: 35 }];

      const selectedVariant: Variant = variants[varIdx] || variants[0];
      let price = selectedVariant.price !== undefined && selectedVariant.price !== null && selectedVariant.price !== ""
        ? Number(selectedVariant.price)
        : Number(product.price);

      let stock = typeof selectedVariant.stock === "number"
        ? selectedVariant.stock
        : (selectedVariant.stock ? Number(selectedVariant.stock) : 35);

      const matchedSku = findMatchingSKU(product.skus, selectedVariant.color, sizeVal);
      if (matchedSku) {
        if (typeof matchedSku.price === "number" && Number(matchedSku.price) > 0) {
          price = Number(matchedSku.price);
        }
        if (typeof matchedSku.stock === "number") {
          stock = Number(matchedSku.stock);
        }
      } else {
        const sClean = sizeVal.trim().toUpperCase();
        if (sClean === "L") price += 10;
        else if (sClean === "XL") price += 20;
      }

      return {
        variant: selectedVariant,
        price,
        stock: Math.max(0, stock),
      };
    },
    []
  );

  // Synchronize live prices and inventory for all items in the selected look
  const { totalLookPrice, hasOutOfStockItem, resolvedItemsList } = useMemo(() => {
    if (!selectedLook) {
      return { totalLookPrice: 0, hasOutOfStockItem: false, resolvedItemsList: [] };
    }

    const lookProducts = getLookProducts(selectedLook);
    let total = 0;
    let outOfStock = false;

    const list = lookProducts.map((p) => {
      const varIdx = lookItemVariants[p.id] !== undefined ? lookItemVariants[p.id] : 0;
      const size = lookItemSizes[p.id] || p.sizes?.[0] || "M";
      const resolved = resolveItemData(p, varIdx, size);

      total += resolved.price;
      if (resolved.stock <= 0) {
        outOfStock = true;
      }

      return {
        product: p,
        variantIndex: varIdx,
        variant: resolved.variant,
        size,
        price: resolved.price,
        stock: resolved.stock,
      };
    });

    return { totalLookPrice: total, hasOutOfStockItem: outOfStock, resolvedItemsList: list };
  }, [selectedLook, getLookProducts, lookItemVariants, lookItemSizes, resolveItemData]);

  // Handlers for variant and size dropdown changes
  const handleVariantChange = (productId: number, variantIndex: number) => {
    setLookItemVariants((prev) => ({ ...prev, [productId]: variantIndex }));
  };

  const handleSizeChange = (productId: number, size: string) => {
    setLookItemSizes((prev) => ({ ...prev, [productId]: size }));
  };

  // Add individual piece to cart with verified stock validation
  const handleAddSingleItemToCart = (
    itemData: { product: Product; variant: Variant; size: string; price: number; stock: number },
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    triggerHaptic();

    if (itemData.stock <= 0) {
      showToast(
        t("home.lookbook.toastOutOfStock", '"{title}" ({color}) is currently out of stock.')
          .replace("{title}", productTitle(itemData.product))
          .replace("{color}", itemData.variant.color),
        "error"
      );
      return;
    }

    addToCart(itemData.product, itemData.variant, itemData.size, true, itemData.price, itemData.price, "lookbook");
    setAddedMap((prev) => ({ ...prev, [itemData.product.id]: true }));
    showToast(
      t('home.trending.addedToast', 'Added "{title}" to your shopping bag!').replace(
        "{title}",
        productTitle(itemData.product)
      ),
      "success"
    );
    setTimeout(() => {
      setAddedMap((prev) => ({ ...prev, [itemData.product.id]: false }));
    }, 2000);
  };

  // Add full outfit set to cart with complete look pricing & stock validation
  const handleAddFullLookToCart = () => {
    if (!selectedLook || hasOutOfStockItem || resolvedItemsList.length === 0) return;
    triggerHaptic();

    const OUTFIT_SET_DISCOUNT_PCT = 10;

    resolvedItemsList.forEach((item) => {
      const discountedUnit = Math.round(item.price * (1 - OUTFIT_SET_DISCOUNT_PCT / 100));
      addToCart(
        item.product,
        item.variant,
        item.size,
        false,
        discountedUnit,
        item.price,
        "lookbook"
      );
    });

    setCartOpen(true);
    showToast(
      t("home.lookbook.toastSetAdded", "Complete {count}-piece outfit added with {pct}% Set Discount!")
        .replace("{count}", String(resolvedItemsList.length))
        .replace("{pct}", String(OUTFIT_SET_DISCOUNT_PCT)),
      "success"
    );
    setSelectedLook(null);
  };

  if (isLoading && looks.length === 0) {
    return (
      <div className="py-20 text-center text-xs uppercase tracking-widest text-[var(--gold)] animate-pulse font-sans">
        {t("home.lookbook.loading", "Retrieving Atelier Lookbook...")}
      </div>
    );
  }

  if (looks.length === 0) return null;

  return (
    <>
      <section className={`py-16 md:py-20 w-full max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16 select-none font-sans text-left animate-fadein`}>
        
        {/* Header with Title and Directional Navigation Buttons */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-6 gap-4 border-b border-[var(--border)]/40 pb-6">
          <div>
            <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-1.5 font-bold flex items-center gap-1.5">
              <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
              {displaySubtitle}
            </span>
            <KineticTitle
              text={displayTitle}
              as="h2"
              className="text-2xl sm:text-3xl md:text-4xl font-normal font-serif text-[var(--text)] tracking-wide"
            />
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => scrollByDirection("left")}
              className="border border-[var(--border)] hover:border-[var(--gold)] hover:text-[var(--gold)] text-[var(--text)] w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-95 bg-[var(--card-bg)] shadow-sm"
              aria-label={t("home.lookbook.ariaScrollLeft", "Scroll lookbook left")}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => scrollByDirection("right")}
              className="border border-[var(--border)] hover:border-[var(--gold)] hover:text-[var(--gold)] text-[var(--text)] w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-95 bg-[var(--card-bg)] shadow-sm"
              aria-label={t("home.lookbook.ariaScrollRight", "Scroll lookbook right")}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-6">
          {categories.map((cat) => {
            const isSelected = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  triggerHaptic();
                  setActiveCategory(cat);
                }}
                className={`px-4 py-2 text-[9px] uppercase tracking-widest font-bold rounded-full border transition-all cursor-pointer whitespace-nowrap active:scale-95 shadow-sm ${
                  isSelected
                    ? "border-[var(--gold)] bg-[var(--gold)] text-black font-black scale-105"
                    : "border-[var(--border)] text-[var(--text)]/70 hover:border-[var(--gold)] hover:text-[var(--gold)] bg-[var(--card-bg)]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Smooth Horizontal Runway Track (Mouse Drag & Touch Swipe Supported) */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScrollUpdate}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUpOrLeave}
          onMouseLeave={handleMouseUpOrLeave}
          className={`flex overflow-x-auto scroll-smooth gap-5 md:gap-7 pb-6 no-scrollbar snap-x snap-mandatory px-1 select-none ${
            isMouseDown ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          {filteredLooks.map((rawLook, idx) => {
            const look = localizeLook(rawLook);
            const validProductsCount = getLookProducts(rawLook).length;

            return (
              <article
                key={look.id}
                onClick={(e) => {
                  if (hasMoved) {
                    e.preventDefault();
                    e.stopPropagation();
                  } else {
                    triggerHaptic();
                    setSelectedLook(look);
                  }
                }}
                className="group relative w-[280px] sm:w-[320px] md:w-[360px] lg:w-[380px] shrink-0 snap-start bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden hover:border-[var(--gold)]/70 transition-all duration-500 cursor-pointer shadow-md flex flex-col justify-between"
              >
                {/* Portrait Image with Curtain Reveal */}
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[var(--bg)]">
                  <CurtainReveal
                    direction="up"
                    delay={(idx % 3) * 0.15}
                    className="w-full h-full absolute inset-0"
                  >
                    <Image
                      src={look.image}
                      alt={look.title}
                      fill
                      draggable={false}
                      sizes="(max-width: 768px) 300px, 400px"
                      priority={idx < 2}
                      loading={idx < 2 ? "eager" : "lazy"}
                      className="object-cover group-hover:scale-105 transition-transform duration-[1500ms]"
                    />
                  </CurtainReveal>

                  <span className="absolute top-4 left-4 z-20 bg-black/75 backdrop-blur-md text-[var(--gold)] text-[8px] uppercase tracking-widest font-bold px-3 py-1 rounded-full border border-[var(--gold)]/30 shadow-md">
                    {look.category}
                  </span>
                </div>

                {/* Editorial Details */}
                <div className="p-5 flex flex-col gap-1.5 text-left bg-[var(--card-bg)]">
                  <div className="flex justify-between items-center text-[8px] uppercase font-mono text-[var(--muted)]">
                    <span>{t("home.lookbook.taggedPieces", "Tagged Pieces: {count}").replace("{count}", String(validProductsCount))}</span>
                    <span className="text-[var(--gold)] font-bold">{t("home.lookbook.lookNumber", "Look {count}").replace("{count}", String(idx + 1).padStart(2, "0"))}</span>
                  </div>

                  <h3 className="font-serif text-base sm:text-lg font-semibold text-[var(--text)] group-hover:text-[var(--gold)] transition-colors leading-snug truncate">
                    {look.title}
                  </h3>

                  <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed line-clamp-2">
                    {look.description}
                  </p>

                  <div className="flex justify-end mt-2 pt-2 border-t border-[var(--border)]/30">
                    <span className="inline-flex items-center gap-1.5 text-[9px] uppercase tracking-wider text-[var(--gold)] font-bold group-hover:gap-2 transition-all">
                      {t("home.lookbook.inspectOutfit", "Inspect Outfit Set")} <ArrowRight size={12} />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Dynamic Horizontal Progress Bar */}
        <div className="w-full max-w-xs mx-auto h-1.5 bg-[var(--border)]/60 rounded-full overflow-hidden mt-2 shadow-inner">
          <div
            style={{ width: `${Math.min(100, Math.max(10, scrollProgress))}%` }}
            className="h-full bg-gradient-to-r from-[var(--gold)] to-amber-500 rounded-full transition-all duration-150 ease-out shadow-[0_0_8px_rgba(197,168,128,0.5)]"
          />
        </div>
      </section>

      {/* Outfit Set Modal (Portaled directly to document.body) */}
      {isClient &&
        localizedSelectedLook &&
        createPortal(
          <div
            className="fixed inset-0 bg-black/85 backdrop-blur-md z-[99999] flex items-center justify-center p-4 sm:p-6 animate-fadein font-sans select-none"
            onClick={() => setSelectedLook(null)}
          >
            <div
              className="bg-[var(--card-bg)] border border-[var(--gold)]/40 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto no-scrollbar shadow-2xl relative text-left"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setSelectedLook(null)}
                className="absolute top-5 right-5 z-30 text-[var(--muted)] hover:text-white bg-black/60 backdrop-blur-md p-2 rounded-full border border-white/15 cursor-pointer transition-colors"
                aria-label={t("home.lookbook.ariaClose", "Close Lookbook Modal")}
              >
                <X size={16} />
              </button>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 p-6 md:p-8">
                {/* Left Column: Model Image */}
                <div className="md:col-span-5 relative aspect-[3/4] w-full rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] shadow-md">
                  <Image
                    src={localizedSelectedLook.image}
                    alt={localizedSelectedLook.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 400px"
                    className="object-cover"
                    priority
                  />
                </div>

                {/* Right Column: Outfit Items & Add to Bag */}
                <div className="md:col-span-7 flex flex-col justify-between gap-5 text-left">
                  <div>
                    <span className="text-[8px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold block">
                      {t("home.lookbook.outfitCuration", "{category} · Outfit Curation").replace("{category}", localizedSelectedLook.category)}
                    </span>
                    <h3 className="font-serif text-2xl font-normal text-[var(--text)] mt-1">
                      {localizedSelectedLook.title}
                    </h3>
                    <p className="text-xs text-[var(--muted)] leading-relaxed font-light mt-2">
                      {localizedSelectedLook.description}
                    </p>

                    {localizedSelectedLook.designerNote && (
                      <p className="text-xs italic text-[var(--gold)]/90 mt-3 border-l-2 border-[var(--gold)] pl-3 font-light leading-relaxed bg-[var(--gold)]/5 p-2 rounded-r-xl">
                        &ldquo;{localizedSelectedLook.designerNote}&rdquo;
                      </p>
                    )}
                  </div>

                  {/* Itemized Product List */}
                  <div className="border-t border-[var(--border)] pt-4 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] uppercase tracking-wider text-[var(--gold)] font-bold block">
                        {t("home.lookbook.includedPieces", "Included Pieces ({count})").replace("{count}", String(resolvedItemsList.length))}
                      </span>
                      <span className="text-[8.5px] text-[var(--muted)] font-mono">
                        {t("home.lookbook.customizeNote", "Customize color & size below:")}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto no-scrollbar pr-1">
                      {resolvedItemsList.map((itemData, pIdx) => {
                        const isAdded = addedMap[itemData.product.id] || false;
                        const isSoldOut = itemData.stock <= 0;

                        return (
                          <div
                            key={itemData.product.id}
                            className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-2xl border transition-all duration-300 gap-3 ${
                              isSoldOut
                                ? "bg-red-500/5 border-red-500/20 opacity-80"
                                : "bg-[var(--bg)]/40 border-[var(--border)]/60 hover:border-[var(--gold)]/40"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-5 h-5 rounded-full bg-[var(--gold)]/20 text-[var(--gold)] text-[9px] font-mono font-bold flex items-center justify-center shrink-0">
                                #{pIdx + 1}
                              </span>

                              <div className="relative w-10 h-12 rounded-xl overflow-hidden border border-[var(--border)] bg-black shrink-0">
                                <Image
                                  src={itemData.variant.image || itemData.product.image}
                                  alt={productTitle(itemData.product)}
                                  fill
                                  sizes="40px"
                                  className="object-cover"
                                />
                              </div>

                              <div className="text-left min-w-0">
                                <Link
                                  href={`/product/${itemData.product.id}`}
                                  className="font-serif text-xs font-semibold text-[var(--text)] hover:text-[var(--gold)] transition-colors truncate block max-w-[120px] sm:max-w-[160px]"
                                  onClick={() => setSelectedLook(null)}
                                >
                                  {productTitle(itemData.product)}
                                </Link>

                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-[10px] text-[var(--gold)] font-mono font-bold">
                                    {currency}{itemData.price.toLocaleString()}
                                  </span>

                                  {isSoldOut ? (
                                    <span className="text-[7.5px] font-bold text-red-500 uppercase bg-red-500/10 px-1.5 py-0.2 rounded">
                                      {t("home.lookbook.outOfStock", "Out of Stock")}
                                    </span>
                                  ) : (
                                    <span className="text-[7.5px] font-bold text-green-600 uppercase bg-green-500/10 px-1.5 py-0.2 rounded">
                                      {t("home.lookbook.inStockCount", "{count} In Stock").replace("{count}", String(itemData.stock))}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto flex-wrap">
                              {/* Color Variant Selector */}
                              {itemData.product.variants && itemData.product.variants.length > 1 && (
                                <select
                                  value={itemData.variantIndex}
                                  onChange={(e) => handleVariantChange(itemData.product.id, Number(e.target.value))}
                                  className="bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-2 py-1 text-[9px] font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                                >
                                  {itemData.product.variants.map((v, vIdx) => (
                                    <option key={vIdx} value={vIdx}>
                                      {v.color}
                                    </option>
                                  ))}
                                </select>
                              )}

                              {/* Size Selector */}
                              {itemData.product.sizes && itemData.product.sizes.length > 0 && (
                                <select
                                  value={itemData.size}
                                  onChange={(e) => handleSizeChange(itemData.product.id, e.target.value)}
                                  className="bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-2 py-1 text-[9px] font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
                                >
                                  {itemData.product.sizes.map((sz) => (
                                    <option key={sz} value={sz}>
                                      {t("home.lookbook.sizeOption", "Size: {size}").replace("{size}", sz)}
                                    </option>
                                  ))}
                                </select>
                              )}

                              {/* Add Single Piece Button */}
                              <button
                                type="button"
                                disabled={isSoldOut}
                                onClick={(e) => handleAddSingleItemToCart(itemData, e)}
                                className={`px-2.5 py-1.5 rounded-xl text-[8px] font-bold uppercase tracking-wider transition-all cursor-pointer active:scale-90 flex items-center gap-1 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed ${
                                  isAdded
                                    ? "bg-green-600 text-white border border-green-600"
                                    : "border border-[var(--gold)]/40 text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black"
                                }`}
                                aria-label={t("home.lookbook.ariaAddItem", "Add {title} to cart").replace("{title}", productTitle(itemData.product))}
                              >
                                {isAdded ? <Check size={11} /> : <ShoppingBag size={11} />}
                                <span>{isAdded ? t("home.lookbook.added", "Added") : isSoldOut ? t("home.lookbook.unavailable", "Unavailable") : t("home.lookbook.quickAdd", "+ Add")}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Complete Outfit Set Action */}
                  <div className="space-y-3 pt-3 border-t border-[var(--border)]/50">
                    <div className="flex justify-between items-baseline text-xs">
                      <span className="text-[10px] uppercase tracking-wider text-[var(--muted)] font-bold">
                        {t("home.lookbook.setTotal", "Complete Outfit Set Total:")}
                      </span>
                      <span className="font-serif text-xl font-bold text-[var(--gold)] font-mono">
                        {currency}{totalLookPrice.toLocaleString()}
                      </span>
                    </div>

                    {hasOutOfStockItem && (
                      <div className="p-2.5 bg-red-500/10 border border-red-500/25 rounded-xl text-red-500 text-[9px] flex items-center gap-1.5">
                        <AlertCircle size={13} className="shrink-0" />
                        <span>{t("home.lookbook.stockWarning", "One or more items in this outfit set are currently out of stock. Please select in-stock variants or add available pieces individually.")}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={hasOutOfStockItem || resolvedItemsList.length === 0}
                      onClick={handleAddFullLookToCart}
                      className="w-full py-4 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-sans text-[10px] font-black tracking-widest uppercase rounded-2xl transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer active:scale-95 shadow-xl border border-transparent hover:border-[var(--gold)] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Sparkles size={14} />
                      {hasOutOfStockItem
                        ? t("home.lookbook.setUnavailable", "Complete Set Unavailable (Stock Depleted)")
                        : t("home.lookbook.shopCompleteSet", "Shop Complete Outfit Set ({count} Pieces • {amount}) ➔")
                            .replace("{count}", String(resolvedItemsList.length))
                            .replace("{amount}", `${currency}${totalLookPrice.toLocaleString()}`)}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

export default Lookbook;
