// components/product/PdpBand.tsx
// Full-bleed editorial band used below the fold on the product detail page.
// The band spans the entire viewport width so the page reads with a luxury
// "contract — expand" rhythm (constrained buy grid, then wide editorial
// sections), while the inner container keeps the band content aligned with
// the constrained top grid above. `tone="muted"` lifts the band onto the
// elevated card background with hairline borders for alternating stripes.

"use client";

import type { ReactNode } from "react";

// Shared width logic for the product detail page: generous gutters on every
// screen (the luxury signal), stepping wider on xl/2xl monitors so large
// desktops never feel like a narrow column.
export const PDP_CONTAINER =
  "max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto px-4 md:px-8 xl:px-12 2xl:px-16";

interface PdpBandProps {
  tone?: "default" | "muted";
  children: ReactNode;
}

export function PdpBand({ tone = "default", children }: PdpBandProps) {
  return (
    <section
      className={
        tone === "muted"
          ? "w-full bg-[var(--card-bg)]/40 border-y border-[var(--border)]/40"
          : "w-full"
      }
    >
      <div className={`${PDP_CONTAINER} py-14 md:py-20`}>{children}</div>
    </section>
  );
}

export default PdpBand;
