// app/manifest.ts
//
// Serves the PWA manifest. Store name and icon are pulled from store
// settings so installed home-screen apps reflect the current brand.

import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  let storeName = "MAISON";
  let pwaIcon = "/icon.png";

  try {
    const setting = await prisma.storeSetting.findUnique({
      where: { id: "store-config-default" },
    });
    if (setting) {
      if (setting.storeName) storeName = setting.storeName;
      // Prefer the dedicated PWA icon; fall back to the general logo.
      if (setting.pwaIconUrl) pwaIcon = setting.pwaIconUrl;
      else if (setting.storeLogoUrl) pwaIcon = setting.storeLogoUrl;
    }
  } catch (e) {
    console.warn("[Manifest] Failed to query store settings from database, using fallback:", e);
  }

  return {
    name: `${storeName} — Luxury Ateliers & Heritage`,
    short_name: storeName,
    description: "Curated luxury collection, bespoke tailoring, and worldwide insured shipping.",
    start_url: "/",
    id: "/",
    display: "standalone",
    background_color: "#0D0D0D",
    theme_color: "#C5A880",
    orientation: "portrait",
    icons: [
      {
        src: pwaIcon,
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: pwaIcon,
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: pwaIcon,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: pwaIcon,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
