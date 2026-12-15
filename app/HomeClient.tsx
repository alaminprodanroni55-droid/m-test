// app/HomeClient.tsx
// This client component serves as the main entry point for the homepage.
// It renders a dynamic sequence of sections based on the layout configuration
// fetched from the server. Sections are lazily loaded using Next.js dynamic
// imports to optimize performance. The component integrates with the global
// ProductsContext and StoreSettings to display real-time product data,
// flash sales, trending items, and editorial content.

"use client";

import { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import type { Slide as HeroSlideItem } from "@/components/HeroSlider";
import { HeroSlider } from "@/components/HeroSlider";
import type { PressLogoItem } from "@/components/PressLogosSection";
import type { LookbookItem } from "@/components/Lookbook";
import type { StatItem } from "@/components/StatsCounter";
import type { UGCItem } from "@/components/InstagramUGCGallery";
import type { TestimonialItem } from "@/components/TestimonialsSection";
import type { BlogItem } from "@/components/JournalSection";
import type { FAQItem } from "@/components/FAQAccordion";
import { PressLogosSection } from "@/components/PressLogosSection";
import { CategoriesSection } from "@/components/CategoriesSection";
import { FlashSaleSection } from "@/components/FlashSaleSection";
import { DealOfDaySection } from "@/components/DealOfDaySection";
import { TrendingNowSection } from "@/components/TrendingNowSection";
import { BestSellersSection } from "@/components/BestSellersSection";
import type { Product, StoreSettings } from "@/types/ecommerce";
import type { Coupon } from "@/context/ProductsContext";
import { useProducts } from "@/context/ProductsContext";
import { DEFAULT_HOMEPAGE_SECTIONS } from "@/lib/constants";

// Below-the-fold components are loaded lazily to reduce initial bundle size.
const CraftsmanshipVideoBanner = dynamic(
  () => import("@/components/CraftsmanshipVideoBanner").then((m) => m.CraftsmanshipVideoBanner),
  { loading: () => <div className="h-96 bg-[var(--bg)] animate-pulse" /> }
);

const Lookbook = dynamic(
  () => import("@/components/Lookbook").then((m) => m.Lookbook),
  { loading: () => <div className="h-96 bg-[var(--bg)] animate-pulse" /> }
);

const NewCollectionSection = dynamic(
  () => import("@/components/NewCollectionSection").then((m) => m.NewCollectionSection),
  { loading: () => <div className="h-96 bg-[var(--bg)] animate-pulse" /> }
);

const InstagramUGCGallery = dynamic(
  () => import("@/components/InstagramUGCGallery").then((m) => m.InstagramUGCGallery),
  { loading: () => <div className="h-96 bg-[var(--bg)] animate-pulse" /> }
);

const StatsCounter = dynamic(
  () => import("@/components/StatsCounter").then((m) => m.StatsCounter),
  { loading: () => <div className="h-48 bg-[var(--bg)] animate-pulse" /> }
);

const TestimonialsSection = dynamic(
  () => import("@/components/TestimonialsSection").then((m) => m.TestimonialsSection),
  { loading: () => <div className="h-96 bg-[var(--bg)] animate-pulse" /> }
);

const JournalSection = dynamic(
  () => import("@/components/JournalSection").then((m) => m.JournalSection),
  { loading: () => <div className="h-96 bg-[var(--bg)] animate-pulse" /> }
);

const FAQAccordion = dynamic(
  () => import("@/components/FAQAccordion").then((m) => m.FAQAccordion),
  { loading: () => <div className="h-96 bg-[var(--bg)] animate-pulse" /> }
);

const VIPNewsletter = dynamic(
  () => import("@/components/VIPNewsletter").then((m) => m.VIPNewsletter),
  { loading: () => <div className="h-96 bg-[var(--bg)] animate-pulse" /> }
);

interface HomeClientProps {
  initialLayout?: { id: string; label: string; enabled: boolean }[];
  initialHeroSlides?: HeroSlideItem[];
  initialProducts?: Product[];
  initialStoreSettings?: StoreSettings | null;
  initialPressLogos?: PressLogoItem[];
  initialLooks?: LookbookItem[];
  initialStats?: StatItem[];
  initialUgcPosts?: UGCItem[];
  initialTestimonials?: TestimonialItem[];
  initialBlogs?: BlogItem[];
  initialFaqs?: FAQItem[];
  initialCoupons?: Coupon[];
}

interface FlashSaleConfigData {
  title?: string;
  badgeText?: string;
  endDate?: string | null;
  dealBadge?: string;
  dealEndDate?: string | null;
  trendingTitle?: string;
  trendingBadge?: string;
}

export default function HomeClient({
  initialLayout,
  initialHeroSlides = [],
  initialProducts = [],
  initialStoreSettings = null,
  initialPressLogos = [],
  initialLooks,
  initialStats = [],
  initialUgcPosts = [],
  initialTestimonials = [],
  initialBlogs = [],
  initialFaqs = [],
  initialCoupons = [],
}: HomeClientProps) {
  const { products: contextProducts, storeSettings: contextSettings, seedCatalog } = useProducts();
  const storeSettings = initialStoreSettings || contextSettings;

  // Seeds the shared catalog with the server-rendered products so context
  // consumers (search, cart, any context-driven UI) have real data on first
  // paint — no waiting for the client-side bootstrap request.
  useEffect(() => {
    seedCatalog(initialProducts);
  }, [seedCatalog, initialProducts]);

  // Resolve the product list from server props or context, preferring server data for zero-flicker.
  const safeProducts = useMemo<Product[]>(() => {
    if (initialProducts && initialProducts.length > 0) return initialProducts;
    if (contextProducts && contextProducts.length > 0) return contextProducts;
    return [];
  }, [initialProducts, contextProducts]);

  // Initialize layout order from server-provided data or fallback to default.
  const [layoutOrder, setLayoutOrder] = useState<
    { id: string; label: string; enabled: boolean }[]
  >(() => {
    if (initialLayout && Array.isArray(initialLayout) && initialLayout.length > 0) {
      return initialLayout;
    }
    return DEFAULT_HOMEPAGE_SECTIONS;
  });

  // Synchronize layout state when server props change (e.g., after navigation).
  useEffect(() => {
    if (initialLayout && Array.isArray(initialLayout) && initialLayout.length > 0) {
      setLayoutOrder(initialLayout);
    }
  }, [initialLayout]);

  // Parse the flash sale configuration from store settings.
  const flashSaleConfig = useMemo<FlashSaleConfigData | null>(() => {
    if (!storeSettings?.statsConfig) return null;
    try {
      let parsed: unknown = storeSettings.statsConfig;
      if (typeof parsed === "string") parsed = JSON.parse(parsed);
      if (typeof parsed === "string") parsed = JSON.parse(parsed);
      return typeof parsed === "object" && parsed !== null ? (parsed as FlashSaleConfigData) : null;
    } catch {
      return null;
    }
  }, [storeSettings?.statsConfig]);

  // Renders a specific section based on its identifier.
  const renderSection = (id: string) => {
    switch (id) {
      case "hero_slider":
        return <HeroSlider key={id} initialSlides={initialHeroSlides} />;

      case "press_logos":
        return <PressLogosSection key={id} initialLogos={initialPressLogos} />;

      case "categories":
        return (
          <CategoriesSection
            key={id}
            products={safeProducts}
            storeSettings={storeSettings}
          />
        );

      case "flash_sale":
        return (
          <FlashSaleSection
            key={id}
            products={safeProducts}
            storeSettings={storeSettings}
            flashSaleConfig={flashSaleConfig}
          />
        );

      case "deal_of_day":
        return (
          <DealOfDaySection
            key={id}
            products={safeProducts}
            storeSettings={storeSettings}
            flashSaleConfig={flashSaleConfig}
          />
        );

      case "trending_now":
        return (
          <TrendingNowSection
            key={id}
            products={safeProducts}
            storeSettings={storeSettings}
            flashSaleConfig={flashSaleConfig}
          />
        );

      case "bestsellers":
        return (
          <BestSellersSection
            key={id}
            products={safeProducts}
            storeSettings={storeSettings}
          />
        );

      case "video_banner":
        return <CraftsmanshipVideoBanner key={id} storeSettings={storeSettings} />;

      case "lookbook":
        return <Lookbook key={id} initialLooks={initialLooks} />;

      case "new_collection":
        return (
          <NewCollectionSection
            key={id}
            products={safeProducts}
            storeSettings={storeSettings}
          />
        );

      case "ugc_gallery":
        return <InstagramUGCGallery key={id} initialUgcPosts={initialUgcPosts} />;

      case "stats_counter":
        return <StatsCounter key={id} initialStats={initialStats} />;

      case "testimonials":
        return <TestimonialsSection key={id} initialTestimonials={initialTestimonials} />;

      case "journal":
        return <JournalSection key={id} initialBlogs={initialBlogs} storeSettings={storeSettings} />;

      case "faq":
        return <FAQAccordion key={id} initialFaqs={initialFaqs} />;

      case "newsletter":
        return <VIPNewsletter key={id} storeSettings={storeSettings} coupons={initialCoupons} />;

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col">
      {layoutOrder
        .filter((sec) => sec.enabled)
        .map((sec) => renderSection(sec.id))}
    </div>
  );
}
