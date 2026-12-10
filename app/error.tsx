// app/error.tsx
// This is the global error boundary component for the Next.js application.
// It catches unhandled errors in the application and displays a user-friendly
// fallback UI with a recovery mechanism. The component logs error details to
// the console and provides options to retry the failed operation or navigate
// back to the home page. This boundary is automatically used by Next.js
// to replace the crashed component tree with this fallback UI.

"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, ArrowLeft } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";

export default function GlobalErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useTranslation();
  // Log the error details to the console for debugging purposes.
  // This helps developers identify issues reported by users.
  useEffect(() => {
    console.error("Maison Global Error Boundary Caught:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center px-6 text-center font-sans select-none">
      <div className="max-w-md bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-8 shadow-2xl flex flex-col items-center gap-6 animate-fadein">
        
        {/* Error icon with pulse animation to draw attention */}
        <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 animate-pulse">
          <AlertTriangle size={32} />
        </div>

        {/* Status badge indicating this is a server/network error */}
        <span className="text-[8px] uppercase tracking-[0.4em] text-[var(--gold)] font-bold block">
          {t("errors.sBadge", "500 · Server & Network Exception")}
        </span>

        {/* Error description and user guidance */}
        <div className="space-y-2">
          <h1 className="font-serif text-2xl md:text-3xl text-[var(--text)] font-normal tracking-wide">
            {t("errors.sTitle", "Atelier Service Interrupted")}
          </h1>
          <p className="text-xs text-[var(--muted)] leading-relaxed font-light">
            {t("errors.sBody", "We encountered a temporary network or server exception inside our ateliers. Our engineers have been notified.")}
          </p>
        </div>

        {/* Display the error reference ID if available for support tracking */}
        {error.digest && (
          <div className="p-2 bg-[var(--bg)] border border-[var(--border)]/60 rounded text-[9px] font-mono text-[var(--muted)] truncate w-full">
            {t("errors.refId", "Ref ID:")} {error.digest}
          </div>
        )}

        {/* Recovery action buttons: retry or navigate home */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full py-3.5 bg-[var(--gold)] text-black hover:bg-black hover:text-[var(--gold)] text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            <RotateCcw size={13} /> {t("errors.tryAgain", "Try Again")}
          </button>
          
          <Link
            href="/"
            className="w-full py-3.5 border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)] text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2"
          >
            <ArrowLeft size={13} /> {t("errors.backToStore", "Back to Store")}
          </Link>
        </div>

      </div>
    </div>
  );
}
