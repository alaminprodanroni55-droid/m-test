// components/ui/PageContainer.tsx
//
// Single source of truth for page width across the storefront: generous
// luxury gutters on every screen, stepping up on xl/2xl monitors so large
// desktops read as balanced, never stretched. Every page-level container
// (home sections, shop, product detail bands) resolves through this constant,
// so content edges align perfectly as visitors move between pages and one
// edit retunes the whole site.

export const PAGE_CONTAINER =
  "max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16";

// Deliberately narrow container for conversion-focused pages (checkout):
// fewer distractions and shorter line lengths measurably lift completion.
// Uses the same gutter scale so the page still feels like the same store.
export const FOCUSED_CONTAINER = "max-w-6xl mx-auto px-4 md:px-8";

import type { ReactNode } from "react";

interface PageBandProps {
  tone?: "default" | "muted";
  className?: string;
  children: ReactNode;
}

// Full-bleed editorial band: spans the entire viewport width (the luxury
// "contract — expand" rhythm) while its content stays aligned with the
// constrained containers above. `tone="muted"` lifts the band onto the
// elevated card background with hairline borders for alternating stripes.
export function PageBand({ tone = "default", className = "", children }: PageBandProps) {
  return (
    <section
      className={
        tone === "muted"
          ? `w-full bg-[var(--card-bg)]/40 border-y border-[var(--border)]/40 ${className}`
          : `w-full ${className}`
      }
    >
      <div className={`${PAGE_CONTAINER} py-14 md:py-20`}>{children}</div>
    </section>
  );
}

export default PageBand;
