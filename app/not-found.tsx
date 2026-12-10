// app/not-found.tsx
// This server component renders the custom 404 (Not Found) page for the application.
// It is displayed when a user navigates to a route that does not match any existing
// page. The page provides a user-friendly error message and a call-to-action to
// return to the store's homepage, reinforcing brand identity with elegant typography
// and a rotating compass icon.

import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import type { Metadata } from "next";
import { getServerTranslation } from "@/lib/server-i18n";

// Metadata is statically defined to improve SEO for the 404 page.
export const metadata: Metadata = {
  title: "404 — Page Out of Bounds",
};

export default async function NotFound() {
  let t = (path: string, fallback = ""): string => fallback;
  try {
    t = await getServerTranslation();
  } catch {}

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center px-6 text-center font-sans">
      <div className="max-w-md flex flex-col items-center gap-6">
        {/* Rotating compass icon to visually indicate navigation error */}
        <Compass size={64} className="text-[var(--gold)] animate-spin [animation-duration:8s]" />

        <h1 className="font-serif text-5xl md:text-6xl text-[var(--text)] font-light tracking-wide">
          404
        </h1>

        <div className="flex flex-col gap-2">
          <h2 className="font-serif text-lg text-[var(--text)] font-normal tracking-wide">
            {t("errors.nfTitle", "Collection Out of Bounds")}
          </h2>
          <p className="text-xs text-[var(--muted)] leading-relaxed">
            {t("errors.nfBody", "The page you are looking for has been archived, moved, or does not exist in our private directory.")}
          </p>
        </div>

        {/* Primary action button to guide users back to the store */}
        <Link
          href="/"
          className="mt-4 px-8 py-3.5 bg-[var(--gold)] text-black text-xs font-bold uppercase tracking-widest hover:bg-black hover:text-[var(--gold)] rounded-xl transition-all duration-300 flex items-center gap-2"
        >
          <ArrowLeft size={14} /> {t("errors.nfCta", "Back to Boutique")}
        </Link>
      </div>
    </div>
  );
}
