// app/shop/ShopClient.tsx
//
// Boutique shop page. Owns filter/search/sort/pagination state and mirrors
// it to the URL so presets are shareable. Search hits /api/search; results
// are debounced and memoized. Grid/list toggle is persisted in localStorage.

"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Grid, List, SlidersHorizontal, X, Search,
  ChevronLeft, ChevronRight, Star, RotateCcw,
  ShoppingBag, Heart, Check
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import type { Product, Variant } from "@/types/ecommerce";
import type { SearchResult } from "@/lib/searchEngine";
import { ProductCard } from "@/components/ProductCard";
import { ProductGridSkeleton } from "@/components/SkeletonLoaders";
import { useTranslation } from "@/context/LanguageContext";

// Dual-handle price slider. The two <input type="range"> elements overlap,
// and each handle clamps against the other by a minimum gap of 10 so they
// can't cross.
interface DualRangeSliderProps {
  min: number;
  max: number;
  value: [number, number];
  onChange: (value: [number, number]) => void;
}

const DualRangeSlider: React.FC<DualRangeSliderProps> = ({ min, max, value, onChange }) => {
  const [minVal, setMinVal] = useState(value[0]);
  const [maxVal, setMaxVal] = useState(value[1]);
  const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMinVal(value[0]);
    setMaxVal(value[1]);
  }, [value]);

  useEffect(() => () => {
    if (commitTimer.current) clearTimeout(commitTimer.current);
  }, []);

  // Visual state updates immediately on every tick, but the parent commit is
  // debounced: priceRange drives both the URL-sync (a full RSC navigation on
  // this force-dynamic page) and the results fetch, so committing per tick
  // would fire a server roundtrip for every pixel of a drag.
  const queueCommit = (next: [number, number]) => {
    if (commitTimer.current) clearTimeout(commitTimer.current);
    commitTimer.current = setTimeout(() => onChange(next), 350);
  };

  const minPercent = max > min ? ((minVal - min) / (max - min)) * 100 : 0;
  const maxPercent = max > min ? ((maxVal - min) / (max - min)) * 100 : 100;

  return (
    <div className="relative w-full h-10 flex items-center select-none">
      <style>{`
        input[type="range"]::-webkit-slider-thumb {
          pointer-events: auto; width: 16px; height: 16px; border-radius: 50%;
          background: var(--gold); border: 2px solid var(--card-bg);
          box-shadow: 0 2px 6px rgba(0,0,0,0.3); cursor: pointer;
          -webkit-appearance: none; transition: transform 0.15s ease;
        }
        input[type="range"]::-webkit-slider-thumb:hover { transform: scale(1.25); }
        input[type="range"]::-moz-range-thumb {
          pointer-events: auto; width: 16px; height: 16px; border-radius: 50%;
          background: var(--gold); border: 2px solid var(--card-bg);
          box-shadow: 0 2px 6px rgba(0,0,0,0.3); cursor: pointer; transition: transform 0.15s ease;
        }
        input[type="range"]::-moz-range-thumb:hover { transform: scale(1.25); }
      `}</style>
      <div className="absolute left-0 right-0 h-1.5 bg-[var(--border)] rounded-full pointer-events-none" />
      <div 
        className="absolute h-1.5 bg-[var(--gold)] rounded-full pointer-events-none transition-all duration-75" 
        style={{ left: `${minPercent}%`, right: `${100 - maxPercent}%` }} 
      />
      <input 
        type="range" 
        min={min} 
        max={max} 
        value={minVal}
        onChange={(e) => {
          const v = Math.min(Number(e.target.value), maxVal - 10);
          setMinVal(v);
          queueCommit([v, maxVal]);
        }}
        className="absolute w-full h-1.5 pointer-events-none appearance-none bg-transparent"
        style={{ zIndex: minVal > max - 100 ? 30 : undefined }}
      />
      <input 
        type="range" 
        min={min} 
        max={max} 
        value={maxVal}
        onChange={(e) => {
          const v = Math.max(Number(e.target.value), minVal + 10);
          setMaxVal(v);
          queueCommit([minVal, v]);
        }}
        className="absolute w-full h-1.5 pointer-events-none appearance-none bg-transparent"
      />
    </div>
  );
};

// List-view row for a single product. Uses the first variant and first size
// as defaults so Quick Add works without opening the PDP.
const ListViewProductRow: React.FC<{
  product: Product;
  addToCart: (p: Product, v: Variant, s: string) => boolean;
  toggleWishlist: (p: Product) => void;
  isWishlisted: boolean;
  currency: string;
}> = ({ product, addToCart, toggleWishlist, isWishlisted, currency }) => {
  const { t } = useTranslation();
  const [added, setAdded] = useState(false);
  const currentVariant = product.variants[0] || { image: product.image, color: "Default" };
  const defaultSize = product.sizes && product.sizes.length > 0 ? product.sizes[0] : "Standard";

  const handleQuickAdd = () => {
    // The "✓ Added" state is only honest when the cart actually accepted the
    // line; a refused (out-of-stock) add leaves the button untouched so the
    // cart context's error toast stays the single source of feedback.
    if (addToCart(product, currentVariant, defaultSize)) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row gap-5 bg-[var(--card-bg)] border border-[var(--border)] hover:border-[var(--gold)]/60 p-4 sm:p-5 rounded-2xl transition-all duration-300 group shadow-sm text-left">
      <Link 
        href={`/product/${product.id}`}
        className="relative aspect-square sm:w-44 w-full h-44 sm:h-auto rounded-xl overflow-hidden bg-[var(--bg)] shrink-0 block"
      >
        <Image 
          src={product.image} 
          alt={product.title} 
          fill 
          sizes="(max-width: 640px) 100vw, 176px" 
          className="object-cover group-hover:scale-105 transition-transform duration-[1200ms]" 
        />
        {product.oldPrice && product.oldPrice > product.price && (
          <span className="absolute top-3 left-3 bg-[var(--gold)] text-black font-sans text-[8.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shadow-sm">
            {t("shop.saveBadge", "Save {percent}%").replace("{percent}", String(Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)))}
          </span>
        )}
      </Link>

      <div className="flex-1 flex flex-col justify-between">
        <div>
          <div className="flex justify-between items-baseline gap-2">
            <span className="text-[9.5px] tracking-widest text-[var(--gold)] uppercase font-bold">{product.category}</span>
            <div className="flex items-center gap-0.5 text-[var(--gold)]">
              {(product.reviewsCount || 0) > 0 && (
                <>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} size={11} fill={i < Math.round(product.rating) ? "currentColor" : "none"} />
                  ))}
                  <span className="text-[9px] text-[var(--muted)] font-mono ml-1">({product.reviewsCount})</span>
                </>
              )}
            </div>
          </div>

          <h3 className="font-serif text-lg text-[var(--text)] mt-1 font-semibold hover:text-[var(--gold)] transition-colors leading-snug">
            <Link href={`/product/${product.id}`}>{product.title}</Link>
          </h3>
          <p className="text-xs text-[var(--muted)] font-light leading-relaxed mt-2 line-clamp-2 max-w-xl font-sans">{product.details}</p>
        </div>

        <div className="flex items-center justify-between mt-5 pt-3.5 border-t border-[var(--border)]/40 gap-4">
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-bold text-[var(--text)] font-serif">{currency}{product.price.toLocaleString()}</span>
            {product.oldPrice && (
              <span className="text-xs text-[var(--muted)] line-through font-light font-sans">{currency}{product.oldPrice.toLocaleString()}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-pressed={isWishlisted}
              className={`w-9 h-9 border rounded-xl flex items-center justify-center cursor-pointer transition-colors active:scale-95 ${
                isWishlisted ? "bg-[var(--gold)] border-[var(--gold)] text-black" : "border-[var(--border)] text-[var(--text)]/60 hover:border-[var(--gold)] hover:text-[var(--gold)]"
              }`}
              title={t("shop.wishlistTitle", "Add to wishlist")}
            >
              <Heart size={14} fill={isWishlisted ? "currentColor" : "none"} />
            </button>

            <button 
              type="button"
              onClick={handleQuickAdd} 
              className={`px-4 h-9 font-sans text-[9.5px] font-bold tracking-wider uppercase rounded-xl transition-all duration-300 flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 ${
                added 
                  ? "bg-green-500 text-white border border-green-500" 
                  : "bg-transparent border border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black"
              }`}
            >
              {added ? <><Check size={12} /> {t("shop.addedLabel", "Added")}</> : <><ShoppingBag size={12} /> {t("shop.addToBagLabel", "Add to Bag")}</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Filter sidebar. Rendered twice (desktop sticky panel + mobile drawer),
// so it stays stateless and receives everything through props.
const SidebarContent: React.FC<{
  allCategories: string[];
  categoryCounts: Record<string, number>;
  selectedCategories: string[];
  toggleCategory: (cat: string) => void;
  priceRange: [number, number];
  setPriceRange: React.Dispatch<React.SetStateAction<[number, number]>>;
  absoluteMin: number;
  absoluteMax: number;
  selectedRating: number | null;
  setSelectedRating: React.Dispatch<React.SetStateAction<number | null>>;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  handleResetFilters: () => void;
  currency: string;
}> = ({ 
  allCategories, 
  categoryCounts,
  selectedCategories, 
  toggleCategory, 
  priceRange, 
  setPriceRange, 
  absoluteMin, 
  absoluteMax, 
  selectedRating, 
  setSelectedRating, 
  searchQuery, 
  setSearchQuery, 
  handleResetFilters, 
  currency
}) => {
  const { t } = useTranslation();
  return (
  <div className="flex flex-col gap-6 text-left font-sans select-none">
    {/* Live search */}
    <div>
      <h3 className="text-xs uppercase tracking-wider text-[var(--gold)] font-bold mb-3">{t("shop.liveSearchTitle", "Live Search")}</h3>
      <div className="relative">
        <input
          type="text"
          placeholder={t("shop.searchPlaceholder", "Search products, SKUs...")}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label={t("shop.searchPlaceholder", "Search products, SKUs...")}
          className="w-full bg-[var(--bg)] border border-[var(--border)] px-3.5 py-2.5 pl-9 rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-light"
        />
        <Search size={13} className="absolute left-3.5 top-3.5 text-[var(--muted)]" />
      </div>
    </div>

    {/* Category list with per-category count badges */}
    <div>
      <h3 className="text-xs uppercase tracking-wider text-[var(--gold)] font-bold mb-3">{t("shop.categoriesTitle", "Categories")}</h3>
      <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto no-scrollbar pr-1">
        {allCategories.map((cat) => {
          const count = categoryCounts[cat] || 0;
          const isSelected = selectedCategories.includes(cat);

          return (
            <label key={cat} className="flex items-center justify-between gap-2 text-xs text-[var(--text)] cursor-pointer select-none group py-0.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <input 
                  type="checkbox" 
                  checked={isSelected} 
                  onChange={() => toggleCategory(cat)} 
                  className="sr-only" 
                />
                <div className={`w-4 h-4 border rounded-md flex items-center justify-center transition-all duration-200 shrink-0 ${
                  isSelected 
                    ? "border-[var(--gold)] bg-[var(--gold)] text-black shadow-[0_0_8px_var(--gold-glow)]" 
                    : "border-[var(--border)] bg-transparent group-hover:border-[var(--gold)]/60"
                }`}>
                  {isSelected && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="w-2.5 h-2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>
                <span className={`truncate text-xs transition-colors duration-200 ${
                  isSelected ? "font-bold text-[var(--text)]" : "text-[var(--text)]/75 group-hover:text-[var(--text)]"
                }`}>
                  {cat.includes("/") ? cat.split("/").map(s => s.trim()).join(" ➔ ") : cat}
                </span>
              </div>

              <span className={`text-[9px] font-mono px-2 py-0.2 rounded-full shrink-0 ${
                isSelected 
                  ? "bg-[var(--gold)]/20 text-[var(--gold)] font-bold" 
                  : "bg-[var(--bg)] text-[var(--muted)]"
              }`}>
                {count}
              </span>
            </label>
          );
        })}
      </div>
    </div>

    {/* Price range */}
    <div>
      <div className="flex justify-between items-center mb-1">
        <h3 className="text-xs uppercase tracking-wider text-[var(--gold)] font-bold">{t("shop.priceRangeTitle", "Price Range")}</h3>
        <span className="text-[10px] text-[var(--gold)] font-mono font-bold">{currency}{priceRange[0].toLocaleString()} – {currency}{priceRange[1].toLocaleString()}</span>
      </div>
      <DualRangeSlider min={absoluteMin} max={absoluteMax} value={priceRange} onChange={setPriceRange} />
      <div className="flex justify-between text-[8.5px] text-[var(--muted)] font-mono font-semibold">
        <span>{t("shop.minLabel", "Min: {amount}").replace("{amount}", currency + absoluteMin.toLocaleString())}</span>
        <span>{t("shop.maxLabel", "Max: {amount}").replace("{amount}", currency + absoluteMax.toLocaleString())}</span>
      </div>
    </div>

    {/* Minimum rating — clicking the active chip again clears it. */}
    <div>
      <h3 className="text-xs uppercase tracking-wider text-[var(--gold)] font-bold mb-3">{t("shop.minRatingTitle", "Minimum Rating")}</h3>
      <div className="flex flex-col gap-1.5">
        {[4, 3, 2].map((star) => (
          <button 
            key={star} 
            type="button"
            onClick={() => setSelectedRating(selectedRating === star ? null : star)}
            className={`flex items-center justify-between text-xs text-left p-2 rounded-xl border transition-all cursor-pointer ${
              selectedRating === star 
                ? "bg-[var(--gold)]/15 border-[var(--gold)] text-[var(--gold)] font-bold shadow-sm" 
                : "border-[var(--border)] text-[var(--text)]/80 hover:bg-[var(--bg)]"
            }`}
          >
            <div className="flex items-center gap-1">
              <div className="flex text-[var(--gold)]">
                {Array.from({ length: star }, (_, i) => <Star key={i} size={11} fill="currentColor" />)}
              </div>
              <span className="text-[11px] ml-1">{t("shop.andUp", "& Up ({rating}.0+)").replace("{rating}", String(star))}</span>
            </div>
            {selectedRating === star && <span className="text-[10px]">✓</span>}
          </button>
        ))}
      </div>
    </div>

    <button 
      type="button"
      onClick={handleResetFilters} 
      className="w-full py-3 border border-red-500/20 hover:border-red-500 text-red-500/80 hover:text-red-500 text-[9.5px] font-bold uppercase tracking-widest rounded-xl flex items-center justify-center gap-1.5 transition-all mt-2 active:scale-95 cursor-pointer"
    >
      <RotateCcw size={12} /> {t("shop.clearAllFilters", "Clear All Filters")}
    </button>
  </div>
  );
};

// Shown when the search API returns zero matches for the current filters.
type PageItem = number | "gap";

// Windowed pagination: keeps at most 5 numbered buttons plus the first and
// last page, with gap markers in between, so the row never overflows.
const getPaginationPages = (current: number, total: number): PageItem[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const wanted = new Set<number>([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => wanted.add(p));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((p) => wanted.add(p));
  const sorted = [...wanted].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const items: PageItem[] = [];
  let prev = 0;
  for (const p of sorted) {
    if (p - prev > 1) items.push("gap");
    items.push(p);
    prev = p;
  }
  return items;
};

const EmptyState: React.FC<{ handleReset: () => void }> = ({ handleReset }) => {
  const { t } = useTranslation();
  return (
  <div className="text-center py-20 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-8 shadow-sm select-none font-sans">
    <Search size={44} className="mx-auto mb-4 text-[var(--gold)] opacity-50 animate-pulse" />
    <h3 className="font-serif text-xl text-[var(--text)] font-semibold">{t("shop.emptyTitle", "No Masterpieces Found")}</h3>
    <p className="text-xs text-[var(--muted)] mt-2 max-w-sm mx-auto leading-relaxed font-light">
      {t("shop.emptyDesc", "No products match your active search or filtering criteria. Try resetting filters to explore the full collection.")}
    </p>
    <button 
      type="button"
      onClick={handleReset} 
      className="mt-6 px-8 py-3 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] text-[9.5px] font-bold uppercase tracking-widest rounded-xl transition-all duration-300 cursor-pointer shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
    >
      {t("shop.emptyResetBtn", "Reset Boutique Filters")}
    </button>
  </div>
  );
};

// The only sort orders both the URL parser and the search API accept; a
// shared list keeps the initializer and the external URL-sync effect from
// drifting apart.
const SORT_OPTIONS = ["featured", "price-asc", "price-desc", "rating", "alphabetical", "newest"];

interface ShopClientProps {
  initialData?: SearchResult;
  initialCategories?: string[];
  initialCategoryCounts?: Record<string, number>;
  absoluteMin?: number;
  absoluteMax?: number;
}

export default function ShopClient({
  initialData,
  initialCategories,
  initialCategoryCounts,
  absoluteMin: serverAbsoluteMin,
  absoluteMax: serverAbsoluteMax,
}: ShopClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addToCart, toggleWishlist, isInWishlist } = useCart();
  const { products: ALL_PRODUCTS, storeSettings } = useProducts();
  const { t } = useTranslation();
  const currency = storeSettings?.currencySymbol || "$";

  // Prefer server-computed bounds (from the RSC payload) when available;
  // otherwise derive them client-side from the full catalog.
  const { absoluteMin, absoluteMax, allCategories, categoryCounts } = useMemo(() => {
    if (initialCategories && initialCategoryCounts && serverAbsoluteMin !== undefined && serverAbsoluteMax !== undefined) {
      return {
        absoluteMin: serverAbsoluteMin,
        absoluteMax: serverAbsoluteMax,
        allCategories: initialCategories,
        categoryCounts: initialCategoryCounts,
      };
    }

    const prices = ALL_PRODUCTS.map((p) => p.price);
    const min = prices.length > 0 ? Math.min(...prices, 0) : 0;
    const max = prices.length > 0 ? Math.max(...prices, 1000) : 1000;

    const counts: Record<string, number> = {};
    const catSet = new Set<string>();

    ALL_PRODUCTS.forEach((p) => {
      const rawCat = (p.category || "General").trim();
      catSet.add(rawCat);
      counts[rawCat] = (counts[rawCat] || 0) + 1;
    });

    return { 
      absoluteMin: min, 
      absoluteMax: max, 
      allCategories: Array.from(catSet),
      categoryCounts: counts 
    };
  }, [ALL_PRODUCTS, initialCategories, initialCategoryCounts, serverAbsoluteMin, serverAbsoluteMax]);

  // View mode is persisted so it survives reloads and back-navigation.
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("maison_shop_view_mode") as "grid" | "list";
      if (saved === "grid" || saved === "list") {
        setViewMode(saved);
      }
    }
  }, []);

  const handleViewModeChange = (mode: "grid" | "list") => {
    setViewMode(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem("maison_shop_view_mode", mode);
      if ("vibrate" in navigator) {
        try { navigator.vibrate(15); } catch (_e) {}
      }
    }
  };

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("search") || searchParams.get("q") || "");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => {
    const cat = searchParams.get("category");
    return cat ? cat.split(",") : [];
  });
  // URL params are untrusted (shared/bookmarked/edited links): parse with
  // finite+bounds validation so malformed values can never render as NaN
  // or produce an inverted price range / rejected API request. A missing
  // param must read as "unset", not 0 — Number(null) is 0, which would
  // silently collapse the range to [min, min] and clamp every search.
  const [priceRange, setPriceRange] = useState<[number, number]>(() => {
    const rawMin = searchParams.get("minPrice");
    const rawMax = searchParams.get("maxPrice");
    const parsedMin = rawMin !== null ? Number(rawMin) : NaN;
    const parsedMax = rawMax !== null ? Number(rawMax) : NaN;
    let lo = Number.isFinite(parsedMin) ? Math.min(absoluteMax, Math.max(absoluteMin, parsedMin)) : absoluteMin;
    let hi = Number.isFinite(parsedMax) ? Math.min(absoluteMax, Math.max(absoluteMin, parsedMax)) : absoluteMax;
    if (lo > hi) [lo, hi] = [hi, lo];
    return [lo, hi];
  });
  const [selectedRating, setSelectedRating] = useState<number | null>(() => {
    const r = Number(searchParams.get("rating"));
    return Number.isFinite(r) && r >= 1 && r <= 5 ? r : null;
  });
  const [sortBy, setSortBy] = useState(() => {
    const s = searchParams.get("sort");
    return s && SORT_OPTIONS.includes(s) ? s : "featured";
  });
  const [currentPage, setCurrentPage] = useState(() => {
    const p = Number(searchParams.get("page"));
    return Number.isFinite(p) && p >= 1 ? Math.floor(p) : 1;
  });
  const [itemsPerPage, setItemsPerPage] = useState<number>(12);

  // Seed from server data so the first paint shows real products instead of
  // the loading skeleton.
  const [productsList, setProductsList] = useState<Product[]>(initialData?.products || []);
  const [totalItemsCount, setTotalItemsCount] = useState(initialData?.pagination?.totalItems || (initialData?.products?.length ?? 0));
  const [totalPages, setTotalPages] = useState(initialData?.pagination?.totalPages || 1);
  const [isLoading, setIsLoading] = useState(false);
  const isInitialMount = useRef(true);

  // Paging state already reflected in the URL, and a flag marking the reset
  // the filter sync performs itself, so the paging effect never double-writes.
  const lastSyncedPaging = useRef({ page: currentPage, limit: itemsPerPage });
  const pagingSyncSkipped = useRef(false);
  // Signature of the last filter state the URL sync has seen. syncURL also
  // depends on currentPage/itemsPerPage, so keying the filter-sync effect on
  // syncURL alone would treat every pagination click as a filter change and
  // snap the user back to page 1. Comparing actual filter values instead
  // makes the reset fire only when a filter genuinely changed.
  const lastFilterSignature = useRef<string>("");

  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  // Push the current filter state back into the URL so it's shareable and
  // survives a refresh. Only non-default values are written to keep the URL
  // short. Uses the debounced search query: router.replace is a full RSC
  // navigation on this force-dynamic page, so syncing the raw query would
  // fire a server roundtrip on every keystroke.
  const syncURL = useCallback((opts?: { resetPage?: boolean }) => {
    const params = new URLSearchParams();
    if (selectedCategories.length > 0) params.set("category", selectedCategories.join(","));
    if (priceRange[0] !== absoluteMin) params.set("minPrice", String(priceRange[0]));
    if (priceRange[1] !== absoluteMax) params.set("maxPrice", String(priceRange[1]));
    if (debouncedSearchQuery) params.set("search", debouncedSearchQuery);
    if (sortBy !== "featured") params.set("sort", sortBy);
    if (selectedRating !== null) params.set("rating", String(selectedRating));
    if (!opts?.resetPage && currentPage > 1) params.set("page", String(currentPage));
    if (itemsPerPage !== 12) params.set("limit", String(itemsPerPage));
    lastSyncedPaging.current = { page: opts?.resetPage ? 1 : currentPage, limit: itemsPerPage };
    router.replace(`/shop?${params.toString()}`, { scroll: false });
  }, [selectedCategories, priceRange, debouncedSearchQuery, sortBy, selectedRating, absoluteMin, absoluteMax, currentPage, itemsPerPage, router]);

  useEffect(() => {
    const filterSignature = JSON.stringify([
      selectedCategories,
      priceRange,
      debouncedSearchQuery,
      sortBy,
      selectedRating,
    ]);
    if (isInitialMount.current) {
      lastFilterSignature.current = filterSignature;
      return;
    }
    if (filterSignature === lastFilterSignature.current) return;
    lastFilterSignature.current = filterSignature;
    pagingSyncSkipped.current = true;
    setCurrentPage(1);
    syncURL({ resetPage: true });
  }, [selectedCategories, priceRange, debouncedSearchQuery, sortBy, selectedRating, syncURL]);

  // Reflect page/limit changes in the URL so a refresh or share keeps the
  // browsing position. Skips the programmatic reset the filter sync above
  // has already written, and skips when paging state already matches the
  // last written URL, so no redundant navigation fires.
  useEffect(() => {
    if (isInitialMount.current) return;
    if (pagingSyncSkipped.current) {
      pagingSyncSkipped.current = false;
      return;
    }
    if (lastSyncedPaging.current.page === currentPage && lastSyncedPaging.current.limit === itemsPerPage) return;
    syncURL();
  }, [currentPage, itemsPerPage, syncURL]);
  
  // Keep state in sync when filters change externally — e.g. a category link
  // in the header or mobile menu navigates to /shop?category=... without a
  // full reload. Every filter is resynced (missing params mean "default",
  // not "keep the old value") and parsed with the same finite+bounds checks
  // as the initializer, so a malformed shared link can't inject NaN or an
  // unvalidated sort. Functional updates that keep the previous array/object
  // identity when nothing changed stop this from retriggering the fetch.
  useEffect(() => {
    const cat = searchParams.get("category");
    const nextCategories = cat
      ? cat.split(",").map((c) => c.trim()).filter((c) => c.length > 0)
      : [];
    setSelectedCategories((prev) =>
      prev.length === nextCategories.length && nextCategories.every((c) => prev.includes(c))
        ? prev
        : nextCategories
    );

    const q = searchParams.get("search") || searchParams.get("q") || "";
    setSearchQuery(q);

    const rawMin = searchParams.get("minPrice");
    const rawMax = searchParams.get("maxPrice");
    const parsedMin = rawMin !== null ? Number(rawMin) : NaN;
    const parsedMax = rawMax !== null ? Number(rawMax) : NaN;
    const lo = Number.isFinite(parsedMin) ? Math.min(absoluteMax, Math.max(absoluteMin, parsedMin)) : absoluteMin;
    const hi = Number.isFinite(parsedMax) ? Math.min(absoluteMax, Math.max(absoluteMin, parsedMax)) : absoluteMax;
    setPriceRange((prev) => (prev[0] === lo && prev[1] === hi ? prev : lo > hi ? [hi, lo] : [lo, hi]));

    const sort = searchParams.get("sort");
    setSortBy(sort && SORT_OPTIONS.includes(sort) ? sort : "featured");

    const rawRating = searchParams.get("rating");
    const parsedRating = rawRating !== null ? Number(rawRating) : NaN;
    setSelectedRating(
      rawRating !== null && Number.isFinite(parsedRating) && parsedRating >= 1 && parsedRating <= 5
        ? parsedRating
        : null
    );

    // Page and limit are part of the URL contract too: without this, the
    // browser back/forward buttons would restore the filters but silently
    // keep the paging state of the page the user navigated away from.
    const rawPage = searchParams.get("page");
    const parsedPage = rawPage !== null ? Number(rawPage) : NaN;
    const nextPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1;
    setCurrentPage((prev) => (prev === nextPage ? prev : nextPage));

    const rawLimit = searchParams.get("limit");
    const parsedLimit = rawLimit !== null ? Number(rawLimit) : NaN;
    const nextLimit = [12, 24, 36, 48].includes(parsedLimit) ? parsedLimit : 12;
    setItemsPerPage((prev) => (prev === nextLimit ? prev : nextLimit));
  }, [searchParams, absoluteMin, absoluteMax]);

  // Refetch results whenever any filter changes. Skipped on the very first
  // render when the RSC already shipped results.
  useEffect(() => {
    if (isInitialMount.current && initialData) {
      isInitialMount.current = false;
      return;
    }

    isInitialMount.current = false;
    let isMounted = true;
    // Aborts the previous request when a newer one starts, so a slow stale
    // response can never overwrite the latest results (race condition).
    const controller = new AbortController();

    const fetchSearchResults = async () => {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (debouncedSearchQuery) params.set("q", debouncedSearchQuery);
      if (selectedCategories.length > 0) params.set("categories", selectedCategories.join(","));
      if (priceRange[0] > absoluteMin) params.set("minPrice", String(priceRange[0]));
      if (priceRange[1] < absoluteMax) params.set("maxPrice", String(priceRange[1]));
      if (selectedRating !== null) params.set("minRating", String(selectedRating));
      params.set("sortBy", sortBy);
      params.set("page", String(currentPage));
      params.set("limit", String(itemsPerPage));

      try {
        const res = await fetch(`/api/search?${params.toString()}`, { signal: controller.signal });
        if (res.ok && isMounted && !controller.signal.aborted) {
          const data = await res.json();
          if (controller.signal.aborted) return;
          setProductsList(data.products || []);
          const nextTotalPages = data.pagination?.totalPages || 1;
          setTotalPages(nextTotalPages);
          setTotalItemsCount(data.pagination?.totalItems || 0);
          setCurrentPage((p) => Math.min(p, nextTotalPages));
        }
      } catch (e) {
        if ((e as Error)?.name !== "AbortError") console.error("Search fetch failed:", e);
      } finally {
        if (isMounted && !controller.signal.aborted) setIsLoading(false);
      }
    };

    void fetchSearchResults();
    return () => { isMounted = false; controller.abort(); };
  }, [debouncedSearchQuery, selectedCategories, priceRange, selectedRating, sortBy, currentPage, itemsPerPage, absoluteMin, absoluteMax, initialData]);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) => 
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  // Wipes every filter and clears the URL back to the bare /shop path.
  const handleResetFilters = () => {
    setSelectedCategories([]); 
    setPriceRange([absoluteMin, absoluteMax]);
    setSelectedRating(null); 
    setSearchQuery(""); 
    setSortBy("featured");
    setCurrentPage(1);
    router.replace("/shop", { scroll: false });
  };

  const sidebarProps = { 
    allCategories, 
    categoryCounts,
    selectedCategories, 
    toggleCategory, 
    priceRange, 
    setPriceRange, 
    absoluteMin, 
    absoluteMax, 
    selectedRating, 
    setSelectedRating, 
    searchQuery, 
    setSearchQuery, 
    handleResetFilters, 
    currency 
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-24 pb-16 font-sans select-none">
      <div className={`max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16`}>

        {/* Page title */}
        <div className="text-center mb-10">
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold">
            {t("shop.eleganceTagline", "Elegance Curated")}
          </span>
          <h1 className="text-3xl md:text-5xl font-normal font-serif text-[var(--text)] tracking-wide">
            {t("shop.pageHeading", "The {brand} Shop").replace("{brand}", storeSettings?.storeName || "Maison")}
          </h1>
          <div className="luxe-hairline w-12 mt-4 mx-auto" />
        </div>

        {/* Category hero — only shown when a single category is filtered. */}
        {selectedCategories.length === 1 && (
          <div className="bg-[var(--card-bg)] border border-[var(--gold)]/30 rounded-3xl p-6 md:p-8 mb-8 text-left animate-fadein relative overflow-hidden shadow-sm select-none">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
              <div className="space-y-1">
                <span className="text-[9px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold block">
                  {t("shop.heroShowcaseTag", "Curated Category Showcase")}
                </span>
                <h2 className="font-serif text-2xl md:text-4xl font-bold text-[var(--text)]">
                  {t("shop.heroCollectionHeading", "{category} Collection").replace("{category}", selectedCategories[0].includes("/")
                    ? selectedCategories[0].split("/").map(s => s.trim()).join(" ➔ ")
                    : selectedCategories[0])}
                </h2>
                <p className="text-xs text-[var(--muted)] font-light leading-relaxed max-w-xl pt-1">
                  {t("shop.heroCollectionDesc", "Exploring all handcrafted masterpieces, tailored items and exclusive drops under the {category} category.").replace("{category}", selectedCategories[0])}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCategories([])}
                className="px-4 py-2 border border-[var(--border)] hover:border-red-500 text-[9px] font-bold uppercase tracking-wider text-[var(--text)] hover:text-red-500 rounded-xl transition-all cursor-pointer shrink-0"
              >
                {t("shop.viewAllCategories", "View All Categories")} ✕
              </button>
            </div>
          </div>
        )}

        {/* Toolbar: filter toggle (mobile), result count, and sort/view controls */}
        <div className="flex flex-wrap items-center justify-between border-b border-[var(--border)] pb-5 mb-6 gap-4 select-none">
          <div className="flex items-center gap-4">
            <button 
              type="button"
              onClick={() => setIsSidebarOpen(true)} 
              className="lg:hidden flex items-center gap-2 border border-[var(--border)] px-4 py-2 text-xs uppercase tracking-wider text-[var(--text)] rounded-xl hover:border-[var(--gold)] cursor-pointer"
            >
              <SlidersHorizontal size={14} /> {t("shop.filtersBtn", "Filters")}
            </button>
            <span className="text-xs text-[var(--muted)] font-medium">
              {t("shop.showingCount", "Showing {shown} of {total} masterpieces").replace("{shown}", String(productsList.length)).replace("{total}", String(totalItemsCount))}
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 flex-wrap justify-end">
            <div className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-2.5 py-2 text-xs text-[var(--text)] font-semibold focus:outline-none focus:border-[var(--gold)] cursor-pointer"
              >
                <option value={12}>{t("shop.perPage", "{count} / page").replace("{count}", "12")}</option>
                <option value={24}>{t("shop.perPage", "{count} / page").replace("{count}", "24")}</option>
                <option value={36}>{t("shop.perPage", "{count} / page").replace("{count}", "36")}</option>
                <option value={48}>{t("shop.perPage", "{count} / page").replace("{count}", "48")}</option>
              </select>
            </div>

            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)} 
              className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-semibold focus:outline-none focus:border-[var(--gold)] cursor-pointer"
            >
              <option value="featured">{t("shop.sortFeatured", "Featured Collection")}</option>
              <option value="price-asc">{t("shop.sortPriceAsc", "Price: Low to High")}</option>
              <option value="price-desc">{t("shop.sortPriceDesc", "Price: High to Low")}</option>
              <option value="rating">{t("shop.sortTopRated", "Top Rated Only")}</option>
              <option value="alphabetical">{t("shop.sortAlphabetical", "Alphabetically (A-Z)")}</option>
              <option value="newest">{t("shop.sortNewest", "Newest Arrivals")}</option>
            </select>

            {/* Grid/list toggle — hidden on the smallest screens where the
                list layout isn't offered. */}
            <div className="hidden sm:flex items-center border border-[var(--border)] rounded-xl overflow-hidden bg-[var(--card-bg)]">
              {[
                { mode: "grid" as const, icon: Grid }, 
                { mode: "list" as const, icon: List }
              ].map(({ mode, icon: Icon }) => (
                <button 
                  key={mode} 
                  type="button"
                  onClick={() => handleViewModeChange(mode)} 
                  className={`p-2 transition-colors cursor-pointer ${
                    viewMode === mode ? "bg-[var(--gold)] text-black" : "text-[var(--text)]/60 hover:text-[var(--text)]"
                  }`} 
                  title={mode === "grid" ? t("shop.gridViewTitle", "Grid view") : t("shop.listViewTitle", "List view")}
                >
                  <Icon size={15} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Active filter chips — each chip removes its own filter on click. */}
        {(selectedCategories.length > 0 || selectedRating !== null || searchQuery.trim() || priceRange[0] !== absoluteMin || priceRange[1] !== absoluteMax) && (
          <div className="flex flex-wrap items-center gap-2 mb-6 animate-fadein text-left select-none">
            <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold mr-1">{t("shop.activeFiltersLabel", "Active Filters:")}</span>
            
            {selectedCategories.map(cat => (
              <span key={cat} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--gold)]/10 border border-[var(--gold)]/30 text-[9px] font-bold uppercase text-[var(--gold)]">
                {cat.includes("/") ? cat.split("/").map(s => s.trim()).join(" ➔ ") : cat}
                <button type="button" onClick={() => toggleCategory(cat)} className="hover:text-red-500 cursor-pointer ml-0.5">✕</button>
              </span>
            ))}

            {selectedRating && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--gold)]/10 border border-[var(--gold)]/30 text-[9px] font-bold uppercase text-[var(--gold)]">
                {t("shop.ratingChip", "{rating}★ & Up").replace("{rating}", String(selectedRating))}
                <button type="button" onClick={() => setSelectedRating(null)} className="hover:text-red-500 cursor-pointer ml-0.5">✕</button>
              </span>
            )}

            {searchQuery && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--gold)]/10 border border-[var(--gold)]/30 text-[9px] font-bold uppercase text-[var(--gold)]">
                &ldquo;{searchQuery}&rdquo;
                <button type="button" onClick={() => setSearchQuery("")} className="hover:text-red-500 cursor-pointer ml-0.5">✕</button>
              </span>
            )}

            <button 
              type="button" 
              onClick={handleResetFilters} 
              className="text-[9px] uppercase font-bold text-red-500 hover:underline ml-2 cursor-pointer"
            >
              {t("shop.clearAll", "Clear All")}
            </button>
          </div>
        )}

        <div className="flex gap-8 items-start">
          {/* Desktop-only sticky filter column */}
          <aside className="hidden lg:block w-64 shrink-0 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-5 sticky top-24 shadow-sm">
            <h2 className="font-serif text-base tracking-wider uppercase font-semibold text-[var(--text)] mb-5 pb-3 border-b border-[var(--border)]">
              {t("shop.boutiqueFiltersTitle", "Boutique Filters")}
            </h2>
            <SidebarContent {...sidebarProps} />
          </aside>

          {/* Product stream — skeleton while the first load is pending,
              empty state when there are no matches, otherwise grid or list. */}
          <main className="flex-1 min-w-0">
            {isLoading && productsList.length === 0 ? (
              <ProductGridSkeleton count={itemsPerPage} />
            ) : (
              <div className={`transition-opacity duration-200 ${isLoading ? "opacity-40 pointer-events-none" : ""}`}>
                {productsList.length === 0 ? (
                  <EmptyState handleReset={handleResetFilters} />
                ) : viewMode === "grid" ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6 w-full">
                    {productsList.map((product, index) => (
                      <ProductCard key={product.id} product={product} priority={index < 4} />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-5">
                    {productsList.map((product) => (
                      <ListViewProductRow
                        key={product.id}
                        product={product}
                        addToCart={addToCart}
                        toggleWishlist={toggleWishlist}
                        isWishlisted={isInWishlist(product.id)}
                        currency={currency}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Pagination — scrolls back to the top of the toolbar on change. */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-12 select-none">
                <button 
                  type="button"
                  onClick={() => {
                    setCurrentPage((p) => Math.max(p - 1, 1));
                    window.scrollTo({ top: 120, behavior: "smooth" });
                  }} 
                  disabled={currentPage === 1} 
                  className="w-10 h-10 border border-[var(--border)] rounded-xl flex items-center justify-center text-[var(--text)] disabled:opacity-30 hover:border-[var(--gold)] active:scale-95 transition-all cursor-pointer bg-[var(--card-bg)] shadow-sm"
                  aria-label={t("shop.prevPage", "Previous Page")}
                >
                  <ChevronLeft size={16} />
                </button>

                {getPaginationPages(currentPage, totalPages).map((item, idx) =>
                  item === "gap" ? (
                    <span key={`gap-${idx}`} className="w-10 text-xs text-[var(--muted)] select-none flex items-center justify-center">…</span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setCurrentPage(item);
                        window.scrollTo({ top: 120, behavior: "smooth" });
                      }}
                      className={`w-10 h-10 text-xs font-semibold rounded-xl border transition-all cursor-pointer shadow-sm ${
                        item === currentPage
                          ? "bg-[var(--gold)] text-black border-[var(--gold)] font-bold shadow-md"
                          : "border-[var(--border)] text-[var(--text)] hover:border-[var(--gold)] bg-[var(--card-bg)]"
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}

                <button 
                  type="button"
                  onClick={() => {
                    setCurrentPage((p) => Math.min(p + 1, totalPages));
                    window.scrollTo({ top: 120, behavior: "smooth" });
                  }} 
                  disabled={currentPage === totalPages} 
                  className="w-10 h-10 border border-[var(--border)] rounded-xl flex items-center justify-center text-[var(--text)] disabled:opacity-30 hover:border-[var(--gold)] active:scale-95 transition-all cursor-pointer bg-[var(--card-bg)] shadow-sm"
                  aria-label={t("shop.nextPage", "Next Page")}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Mobile filter drawer — backdrop closes the sheet; Apply button
          dismisses it after the filter state has already updated live. */}
      {isSidebarOpen && (
        <>
          <div 
            onClick={() => setIsSidebarOpen(false)} 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] animate-fadein" 
          />
          <div className="fixed top-0 bottom-0 left-0 w-4/5 max-w-sm bg-[var(--card-bg)] p-6 shadow-2xl z-[250] overflow-y-auto animate-slidein flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-6 pb-3 border-b border-[var(--border)]">
                <span className="font-serif text-lg tracking-wider uppercase font-semibold text-[var(--text)]">
                  {t("shop.boutiqueFiltersTitle", "Boutique Filters")}
                </span>
                <button 
                  type="button"
                  onClick={() => setIsSidebarOpen(false)} 
                  className="text-[var(--text)]/60 p-1 hover:text-[var(--text)] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <SidebarContent {...sidebarProps} />
            </div>

            <button 
              type="button"
              onClick={() => setIsSidebarOpen(false)} 
              className="w-full py-3.5 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-sans text-xs font-bold tracking-widest uppercase transition-colors duration-300 rounded-xl mt-8 cursor-pointer shadow-md"
            >
              {t("shop.applyFilters", "Apply Filters ({count} Results)").replace("{count}", String(totalItemsCount))}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
