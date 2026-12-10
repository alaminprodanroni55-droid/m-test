// lib/demo/heroSlides.ts
//
// Demonstration homepage hero slider content.

export const DEMO_HERO_SLIDES = [
  {
    id: "fallback-hero-slide-1",
    type: "image" as const,
    mediaUrl: "https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/529436d70051a1c9-1790757138454.webp",
    subtitle: "Haute Atelier Heritage",
    title: "Timeless Mastery\nFor The Discerning Few",
    ctaText: "Explore Ready-to-Wear",
    ctaLink: "/shop?category=Ready-to-Wear",
    order: 0,
  },
  {
    id: "fallback-hero-slide-2",
    type: "image" as const,
    mediaUrl: "https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/e41724b92b6956e7-1790757447258.webp",
    subtitle: "Artisanal Leather Goods",
    title: "Sculpted Silhouettes\nHandcrafted in Florence",
    ctaText: "Discover Leather Goods",
    ctaLink: "/shop?category=Leather Goods",
    order: 1,
  },
  {
    id: "fallback-hero-slide-3",
    type: "video" as const,
    mediaUrl: "https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/videos/2026/09/b67fb31be8d48c9b-silver-smokey-eye-720p.mp4",
    subtitle: "The Autumn Runway Edit",
    title: "Defining Modern\nLuxury & Elegance",
    ctaText: "Watch & Shop Collection",
    ctaLink: "/shop",
    order: 2,
  },
  {
    id: "fallback-hero-slide-4",
    type: "image" as const,
    mediaUrl: "https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/e89eec77ea7528ca-1790757647766.webp",
    subtitle: "Swiss Haute Horlogerie",
    title: "Mechanical Precision\nEngineered for Eternity",
    ctaText: "Inspect Timepieces",
    ctaLink: "/shop?category=Jewelry %26 Watches",
    order: 3,
  },
  {
    id: "fallback-hero-slide-5",
    type: "image" as const,
    mediaUrl: "https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/da01a81fa7141c4d-1790757757889.webp",
    subtitle: "Private Drop Essentials",
    title: "Bespoke Footwear\nHand-Finished in Naples",
    ctaText: "Shop Footwear Collection",
    ctaLink: "/shop?category=Footwear",
    order: 4,
  },
];
