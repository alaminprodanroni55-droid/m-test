// app/page.tsx
// Server component serving as the primary controller for the storefront homepage.
// Fetches cached catalog data, branding settings, hero banners, and press partners in parallel.
// Implements resilient fallback handling to prevent 500 crashes during database latency or unconfigured environments.

export const revalidate = 60;

import type { Metadata } from "next";
import HomeClient from "./HomeClient";
import { getCachedProducts, getCachedStoreSettings, getCachedLookbooks } from "@/lib/cachedData";
import { prisma } from "@/lib/prisma";
import { DEFAULT_HOMEPAGE_SECTIONS } from "@/lib/constants";
import { sanitizeHomepageLayout } from "@/lib/homepage-layout";
import { PRODUCTS_DATA, BLOG_POSTS } from "@/lib/data";
import { getStoreStats } from "@/lib/stats";
import { DEMO_HERO_SLIDES, DEMO_PRESS_LOGOS, DEMO_LOOKBOOK } from "@/lib/demoData";
import type { LookbookItem } from "@/components/Lookbook";
import type { AdminHeroSlide, AdminHomeSection, AdminStatItem } from "@/types/admin";
import type { UGCItem } from "@/components/InstagramUGCGallery";
import type { TestimonialItem } from "@/components/TestimonialsSection";
import type { BlogItem } from "@/components/JournalSection";
import type { FAQItem } from "@/components/FAQAccordion";
import type { Product, StoreSettings } from "@/types/ecommerce";
import type { Coupon } from "@/context/ProductsContext";
import type { PressLogoItem } from "@/components/PressLogosSection";

// Dynamic metadata generator with safe database fallback handling.
export async function generateMetadata(): Promise<Metadata> {
  let brandName = "Atelier";

  try {
    const settings = await getCachedStoreSettings();
    if (settings?.storeName) {
      brandName = settings.storeName;
    }
  } catch (_error) {
    // Fail gracefully to the default brand identity if the database query encounters an issue.
  }

  return {
    title: `Curated Selection | ${brandName} Premium`,
    description: `Discover ${brandName}'s curated luxury collection — exclusive drops, premium materials, worldwide delivery.`,
  };
}

export default async function HomePage() {
  // Pre-seed state with static fallback data to guarantee 100% uptime on fresh deployments.
  let products: Product[] = PRODUCTS_DATA;
  let dbSetting: StoreSettings | null = null;
  let dbSlides: AdminHeroSlide[] = DEMO_HERO_SLIDES as unknown as AdminHeroSlide[];
  let dbPress: PressLogoItem[] = DEMO_PRESS_LOGOS as unknown as PressLogoItem[];
  let dbLooks: LookbookItem[] = DEMO_LOOKBOOK as unknown as LookbookItem[];
  let stats: AdminStatItem[] = [];
  let ugcPosts: UGCItem[] = [];
  let testimonials: TestimonialItem[] = [];
  // Unreachable-DB fallback mirrors the /blog index: static editorial posts
  // render only when the database cannot be reached at all. A reachable but
  // emptied journal overwrites this with an empty list and the section hides.
  let blogs: BlogItem[] = BLOG_POSTS.slice(0, 3) as unknown as BlogItem[];
  let faqs: FAQItem[] = [];
  let coupons: Coupon[] = [];

  try {
    // Execute all asynchronous data queries concurrently for optimal Time-To-First-Byte (TTFB).
    const [fetchedProducts, setting, slides, press, lookbooks, fetchedStats, fetchedUgc, fetchedTestimonials, fetchedBlogs, fetchedFaqs, fetchedCoupons] = await Promise.all([
      getCachedProducts(),
      getCachedStoreSettings(),
      prisma.heroSlide.findMany({ orderBy: { order: "asc" } }),
      prisma.pressLogo.findMany({ orderBy: { order: "asc" } }),
      getCachedLookbooks(),
      getStoreStats(false),
      prisma.ugcPost.findMany({ orderBy: { date: "desc" } }),
      prisma.testimonial.findMany({ orderBy: { date: "desc" } }),
      prisma.blogPost.findMany({ orderBy: { date: "desc" }, take: 3 }),
      prisma.faq.findMany({ orderBy: { order: "asc" } }),
      prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }),
    ]);

    if (fetchedProducts && fetchedProducts.length > 0) {
      products = fetchedProducts;
    }
    if (setting) {
      dbSetting = setting as unknown as StoreSettings;
    }
    if (slides && slides.length > 0) {
      dbSlides = slides as unknown as AdminHeroSlide[];
    }
    if (press && press.length > 0) {
      dbPress = press as unknown as PressLogoItem[];
    }
    if (lookbooks && lookbooks.length > 0) {
      dbLooks = lookbooks;
    }
    if (fetchedStats && fetchedStats.length > 0) {
      stats = fetchedStats;
    }
    // UGC posts are only ever real admin-configured content — an empty or
    // unreachable database leaves the list empty and the section hidden.
    if (fetchedUgc && fetchedUgc.length > 0) {
      ugcPosts = fetchedUgc as unknown as UGCItem[];
    }
    // Testimonials are only ever real admin-configured reviews — an empty or
    // unreachable database leaves the list empty and the section hidden.
    if (fetchedTestimonials && fetchedTestimonials.length > 0) {
      testimonials = fetchedTestimonials as unknown as TestimonialItem[];
    }
    // Journal: an intentionally emptied blog (reachable DB, zero posts) must
    // render an empty section — never resurrect the static fallback.
    if (fetchedBlogs) {
      blogs = fetchedBlogs as unknown as BlogItem[];
    }
    // FAQs are only ever real admin-configured content — an empty or
    // unreachable database leaves the list empty and the section hidden.
    if (fetchedFaqs && fetchedFaqs.length > 0) {
      faqs = fetchedFaqs as unknown as FAQItem[];
    }
    // Coupons let the VIP Newsletter render its true discount label during
    // SSR — an empty or unreachable database leaves the list empty and the
    // component falls back to the default "10%" welcome label.
    if (fetchedCoupons && fetchedCoupons.length > 0) {
      coupons = fetchedCoupons.map((c) => ({
        id: c.id,
        code: c.code,
        discountType: c.discountType as Coupon["discountType"],
        value: c.value,
        minSubtotal: c.minSubtotal,
      }));
    }
  } catch (_error) {
    // Log a non-blocking diagnostic message in the console without crashing the client interface.
    console.warn(
      "[Maison Production Notice] Database unreachable or environment credentials unconfigured. Serving demo fallback assets."
    );
  }

  // Resolve the section layout through the shared sanitizer so hand-edited or
  // legacy DB values can never inject unknown sections, drop newly introduced
  // defaults, or honor malformed enabled flags.
  let layoutOrder: AdminHomeSection[] = DEFAULT_HOMEPAGE_SECTIONS;
  if (dbSetting && dbSetting.homepageLayout) {
    try {
      const parsed: unknown =
        typeof dbSetting.homepageLayout === "string"
          ? JSON.parse(dbSetting.homepageLayout)
          : dbSetting.homepageLayout;
      layoutOrder = sanitizeHomepageLayout(parsed);
    } catch (_parseError) {
      layoutOrder = DEFAULT_HOMEPAGE_SECTIONS;
    }
  }

  // Cleanly serialize store settings to prevent Next.js client-side hydration discrepancies.
  const initialStoreSettings = dbSetting
    ? (JSON.parse(JSON.stringify(dbSetting)) as StoreSettings)
    : null;

  return (
    <HomeClient
      initialLayout={layoutOrder}
      initialHeroSlides={dbSlides}
      initialProducts={products}
      initialStoreSettings={initialStoreSettings}
      initialPressLogos={dbPress}
      initialLooks={dbLooks}
      initialStats={stats}
      initialUgcPosts={ugcPosts}
      initialTestimonials={testimonials}
      initialBlogs={blogs}
      initialFaqs={faqs}
      initialCoupons={coupons}
    />
  );
}
