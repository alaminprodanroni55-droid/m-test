// app/about/page.tsx
// Server-rendered page component for the "About Us" and brand storytelling section.
// Dynamically fetches store branding settings to deliver a white-label experience
// across custom domains, complete with dynamic SEO metadata and structured brand values.

import type { Metadata } from "next";
import Image from "next/image";
import { ShieldCheck, Compass, Anchor } from "lucide-react";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { getServerTranslation } from "@/lib/server-i18n";
import { CurtainReveal } from "@/components/CurtainReveal";
import { PAGE_CONTAINER } from "@/components/ui/PageContainer";

export const dynamic = "force-dynamic";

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

  return (
    <main className="min-h-screen bg-[var(--bg)] pt-24 pb-16 font-sans">
      <div className={`${PAGE_CONTAINER} text-left`}>

        {/* Hero banner: displays founding milestone and dynamic brand headline */}
        <header className="text-center mb-16">
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold">
            {t("about.established", "Established 1994")}
          </span>
          <h1 className="text-3xl md:text-5xl font-normal font-serif text-[var(--text)] tracking-wide">
            {t("about.storyTitle", "The {brand} Story").replace("{brand}", brandName)}
          </h1>
          {/* Decorative accent underline */}
          <div className="w-12 h-0.5 bg-[var(--gold)] mt-4 mx-auto" aria-hidden="true" />
        </header>

        {/* Artisanal heritage section: image and craftsmanship philosophy */}
        <section 
          className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center mb-20 select-none"
          aria-label={t("about.ariaRoots", "Artisanal Roots and Heritage")}
        >
          {/* Image container with responsive aspect ratio and cinematic curtain reveal */}
          <div className="relative aspect-[3/4] md:aspect-square w-full rounded-3xl overflow-hidden border border-[var(--border)] bg-[var(--card-bg)] shadow-sm">
            <CurtainReveal direction="left" delay={0.1} className="w-full h-full absolute inset-0">
              <Image
                src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80"
                alt={`${brandName} Artisanal Workshop`}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
                priority
              />
            </CurtainReveal>
          </div>

          {/* Text content explaining craftsmanship and material dedication */}
          <div className="flex flex-col gap-5">
            <span className="text-[10px] tracking-[0.25em] text-[var(--gold)] uppercase font-semibold">
              {t("about.rootsKicker", "Artisanal Roots")}
            </span>
            <h2 className="font-serif text-2xl md:text-3xl text-[var(--text)] font-normal leading-snug">
              {t("about.rootsTitle", "Crafting Timeless Heritage In Every Single Stitch")}
            </h2>
            <p className="text-xs text-[var(--muted)] leading-relaxed font-light">
              {t("about.rootsP1", "{brand} was founded on the philosophy that true luxury lies in patience and attention to detail. Every garment we design is meticulously crafted at our workshops using only raw, ethically sourced cashmere, full-grain saddle leather, and certified organic materials.").replace("{brand}", brandName)}
            </p>
            <p className="text-xs text-[var(--muted)] leading-relaxed font-light">
              {t("about.rootsP2", "We do not believe in seasons or temporary fashion trends. Instead, we focus on producing limited private drop essentials intended to last a lifetime and be passed down to future generations.")}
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
          <section className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="flex flex-col items-center gap-3">
              <Anchor size={24} className="text-[var(--gold)]" aria-hidden="true" />
              <h3 className="font-serif text-base text-[var(--text)] font-medium">
                {t("about.pillar1Title", "Sustainable Heritage")}
              </h3>
              <p className="text-[11px] text-[var(--muted)] leading-relaxed max-w-xs font-light">
                {t("about.pillar1Body", "We preserve age-old artisanal crafting techniques while implementing strictly organic, zero-waste production.")}
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 border-t md:border-t-0 md:border-l md:border-r border-[var(--border)]/60 pt-8 md:pt-0">
              <ShieldCheck size={24} className="text-[var(--gold)] animate-pulse" aria-hidden="true" />
              <h3 className="font-serif text-base text-[var(--text)] font-medium">
                {t("about.pillar2Title", "Certified Quality")}
              </h3>
              <p className="text-[11px] text-[var(--muted)] leading-relaxed max-w-xs font-light">
                {t("about.pillar2Body", "Each piece undergoes meticulous rigorous inspection, bearing a unique serial registration tag of absolute authenticity.")}
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 border-t md:border-t-0 pt-8 md:pt-0">
              <Compass size={24} className="text-[var(--gold)]" aria-hidden="true" />
              <h3 className="font-serif text-base text-[var(--text)] font-medium">
                {t("about.pillar3Title", "Insured Worldwide Care")}
              </h3>
              <p className="text-[11px] text-[var(--muted)] leading-relaxed max-w-xs font-light">
                {t("about.pillar3Body", "Offering elite worldwide express concierge shipment and easy complimentary 14-day directory returns.")}
              </p>
            </div>
          </section>
        </div>
      </section>

    </main>
  );
}
