// app/contact/page.tsx
// This server component renders the contact page. It fetches store settings
// from the database (using a cached retrieval function) and passes them as
// initial props to the client-side ContactClient component. This approach
// enables server-side rendering of contact information while maintaining
// a smooth client-side experience with zero flicker.

export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import ContactClient from "./ContactClient";
import { getCachedStoreSettings } from "@/lib/cachedData";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";

  return {
    title: `Contact & Correspondence | ${brandName}`,
    description: `Reach ${brandName} client services — boutique inquiries, orders, and private consultations.`,
  };
}

export default async function ContactPage() {
  // Fetch store settings from the database using the cached retrieval function
  // to minimize latency. This data is passed as a prop to the client component
  // for immediate rendering.
  let initialStoreSettings = null;
  try {
    const dbSettings = await getCachedStoreSettings();
    if (dbSettings) {
      // Serialize to a plain object to avoid potential Next.js serialization issues.
      initialStoreSettings = JSON.parse(JSON.stringify(dbSettings));
    }
  } catch (error) {
    console.error("Failed to pre-fetch store settings for contact page:", error);
  }

  // Render the client component with the pre-fetched settings.
  return <ContactClient initialStoreSettings={initialStoreSettings} />;
}
