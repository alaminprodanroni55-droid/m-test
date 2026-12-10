// lib/constants.ts
// Defines global system constants used throughout the application.
// Currently provides the default configuration for homepage section
// visibility and ordering.

export interface HomepageSection {
  id: string;
  label: string;
  enabled: boolean;
}

// Default configuration for all available homepage sections.
// Each section can be toggled on/off via the enabled flag.
export const DEFAULT_HOMEPAGE_SECTIONS: HomepageSection[] = [
  { id: "hero_slider", label: "Hero Banner & Video Slider", enabled: true },
  { id: "press_logos", label: "Press Logos & Partners", enabled: true },
  { id: "categories", label: "Curated Categories Scroll", enabled: true },
  { id: "flash_sale", label: "Maison Flash Sale", enabled: true },
  { id: "deal_of_day", label: "Deal of the Day", enabled: true },
  { id: "trending_now", label: "Trending Now Masterpieces", enabled: true },
  { id: "video_banner", label: "Craftsmanship Video Banner", enabled: true },
  { id: "bestsellers", label: "Maison Bestsellers Showcase", enabled: true },
  { id: "lookbook", label: "The Maison Lookbook", enabled: true },
  { id: "new_collection", label: "New Collection Grid", enabled: true },
  { id: "stats_counter", label: "Stats & Provenance Counter", enabled: true },
  { id: "ugc_gallery", label: "Instagram UGC Gallery", enabled: true },
  { id: "testimonials", label: "Client Testimonials & Stories", enabled: true },
  { id: "journal", label: "Maison Journal (Blog)", enabled: true },
  { id: "faq", label: "Frequently Asked Questions (FAQ)", enabled: true },
  { id: "newsletter", label: "VIP Circle Newsletter", enabled: true },
];
