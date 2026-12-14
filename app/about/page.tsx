// app/about/page.tsx
// Server-rendered "About Us" page. Content is admin-editable from the
// dashboard Page Manager: every field resolves from the
// StoreSetting.aboutPageConfig JSON column first (with bn/ar overrides from
// the central translations column), then falls back to the locale dictionary
// defaults, so the designed copy renders until an admin overrides it.

import type { Metadata } from "next";
import { cookies } from "next/headers";
import Image from "next/image";
import {
  ShieldCheck,
  Compass,
  Anchor,
  Gem,
  Leaf,
  Globe,
  Star,
  Heart,
  Award,
  Feather,
  Layers,
  Crown,
  Recycle,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { getServerTranslation } from "@/lib/server-i18n";
import { parseAboutPageConfig, resolveAboutField, localizeAboutPillars, type AboutPillar } from "@/lib/about-page";
import { canUseNextImage } from "@/lib/remote-image";
import { CurtainReveal } from "@/components/CurtainReveal";
import { PAGE_CONTAINER } from "@/components/ui/PageContainer";

export const dynamic = "force-dynamic";

const PILLAR_ICON_MAP: Record<string, LucideIcon> = {
  Anchor,
  ShieldCheck,
  Compass,
  Gem,
  Leaf,
  Globe,
  Star,
  Heart,
  Award,
  Feather,
  Layers,
  Crown,
  Recycle,
  Sparkles,
};

// Dynamic metadata generator resolving store name from cached database settings
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";

  return {
    title: `Our Story & Heritage | ${brandName}`,
    description: `The ${brandName} story — artisanal roots, certified quality, worldwide concierge care.`,
  };
}

export default async function AboutPage() {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";
  const t = await getServerTranslation();
  const language = (await cookies()).get("maison_language")?.value || "en";

  const cfg = parseAboutPageConfig(settings?.aboutPageConfig);

  const established = resolveAboutField(settings, language, "aboutEstablished", cfg.established, t("about.established", "Established 1994"));
  const storyTitle = resolveAboutField(settings, language, "aboutStoryTitle", cfg.storyTitle, t("about.storyTitle", "The {brand} Story")).replace("{brand}", brandName);
  const heroImageUrl = cfg.heroImageUrl || "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80";
  const heroImageAlt = resolveAboutField(settings, language, "aboutHeroImageAlt", cfg.heroImageAlt, `${brandName} Artisanal Workshop`);
  const rootsKicker = resolveAboutField(settings, language, "aboutRootsKicker", cfg.rootsKicker, t("about.rootsKicker", "Artisanal Roots"));
  const rootsTitle = resolveAboutField(settings, language, "aboutRootsTitle", cfg.rootsTitle, t("about.rootsTitle", "Crafting Timeless Heritage In Every Single Stitch"));
  const rootsP1 = resolveAboutField(settings, language, "aboutRootsP1", cfg.rootsP1, t("about.rootsP1", "{brand} was founded on the philosophy that true luxury lies in patience and attention to detail. Every garment we design is meticulously crafted at our workshops using only raw, ethically sourced cashmere, full-grain saddle leather, and certified organic materials.")).replace("{brand}", brandName);
  const rootsP2 = resolveAboutField(settings, language, "aboutRootsP2", cfg.rootsP2, t("about.rootsP2", "We do not believe in seasons or temporary fashion trends. Instead, we focus on producing limited private drop essentials intended to last a lifetime and be passed down to future generations."));

  const defaultPillars: AboutPillar[] = [
    { icon: "Anchor", title: t("about.pillar1Title", "Sustainable Heritage"), body: t("about.pillar1Body", "We preserve age-old artisanal crafting techniques while implementing strictly organic, zero-waste production.") },
    { icon: "ShieldCheck", title: t("about.pillar2Title", "Certified Quality"), body: t("about.pillar2Body", "Each piece undergoes meticulous rigorous inspection, bearing a unique serial registration tag of absolute authenticity.") },
    { icon: "Compass", title: t("about.pillar3Title", "Insured Worldwide Care"), body: t("about.pillar3Body", "Offering elite worldwide express concierge shipment and easy complimentary 14-day directory returns.") },
  ];
  const pillars = localizeAboutPillars(settings, language, cfg.pillars && cfg.pillars.length > 0 ? cfg.pillars : defaultPillars);

  return (
    <main className="min-h-screen bg-[var(--bg)] pt-24 pb-16 font-sans">
      <div className={`${PAGE_CONTAINER} text-left`}>

        {/* Hero banner: displays founding milestone and dynamic brand headline */}
        <header className="text-center mb-16">
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold">
            {established}
          </span>
          <h1 className="text-3xl md:text-5xl font-normal font-serif text-[var(--text)] tracking-wide">
            {storyTitle}
          </h1>
          {/* Decorative accent underline */}
          <div className="luxe-hairline w-12 mt-4 mx-auto" aria-hidden="true" />
        </header>

        {/* Artisanal heritage section: image and craftsmanship philosophy */}
        <section
          className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center mb-20 select-none"
          aria-label={t("about.ariaRoots", "Artisanal Roots and Heritage")}
        >
          {/* Image container with responsive aspect ratio and cinematic curtain reveal */}
          <div className="relative aspect-[3/4] md:aspect-square w-full rounded-3xl overflow-hidden border border-[var(--border)] bg-[var(--card-bg)] shadow-sm">
            <CurtainReveal direction="left" delay={0.1} className="w-full h-full absolute inset-0">
              {canUseNextImage(heroImageUrl) ? (
                <Image
                  src={heroImageUrl}
                  alt={heroImageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                  priority
                />
              ) : (
                // Hosts outside next.config.js images.remotePatterns would make
                // next/image throw and take the page down; render unoptimized instead.
                <img
                  src={heroImageUrl}
                  alt={heroImageAlt}
                  className="w-full h-full object-cover"
                  loading="eager"
                />
              )}
            </CurtainReveal>
          </div>

          {/* Text content explaining craftsmanship and material dedication */}
          <div className="flex flex-col gap-5">
            <span className="text-[10px] tracking-[0.25em] text-[var(--gold)] uppercase font-semibold">
              {rootsKicker}
            </span>
            <h2 className="font-serif text-2xl md:text-3xl text-[var(--text)] font-normal leading-snug">
              {rootsTitle}
            </h2>
            <p className="text-xs text-[var(--muted)] leading-relaxed font-light">
              {rootsP1}
            </p>
            <p className="text-xs text-[var(--muted)] leading-relaxed font-light">
              {rootsP2}
            </p>
          </div>
        </section>

      </div>

      {/* Full-bleed editorial band: the brand pillars carry the muted card
          background and hairline borders across the entire viewport, giving
          the story page the same contract — expand rhythm as the storefront. */}
      <section
        className="w-full bg-[var(--card-bg)]/40 border-y border-[var(--border)]/40 select-none"
        aria-label={t("about.ariaPillars", "Core Brand Values")}
      >
        <div className={`${PAGE_CONTAINER} py-16`}>
          <section className={`grid grid-cols-1 ${pillars.length === 3 ? "md:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-3"} gap-8 text-center`}>
            {pillars.map((pillar, i) => {
              const IconComponent = PILLAR_ICON_MAP[pillar.icon || "Anchor"] || Anchor;
              return (
                <div
                  key={`${pillar.title || "pillar"}-${i}`}
                  className={`flex flex-col items-center gap-3 ${pillars.length === 3 && i === 1 ? "border-t md:border-t-0 md:border-l md:border-r border-[var(--border)]/60 pt-8 md:pt-0" : ""}`}
                >
                  <IconComponent size={24} className="text-[var(--gold)]" aria-hidden="true" />
                  <h3 className="font-serif text-base text-[var(--text)] font-medium">
                    {pillar.title}
                  </h3>
                  <p className="text-[11px] text-[var(--muted)] leading-relaxed max-w-xs font-light">
                    {pillar.body}
                  </p>
                </div>
              );
            })}
          </section>
        </div>
      </section>

    </main>
  );
}
