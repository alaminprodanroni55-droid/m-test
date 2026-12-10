// components/ui/VideoEmbed.tsx
// Shared wrapper for third-party video iframes (YouTube, Vimeo, Instagram,
// TikTok, Facebook). A branded skeleton sits behind the frame so the slot
// never renders as a dead black box while (or if) the provider loads, and a
// direct-link pill gives viewers an escape hatch to the source platform when
// embeds are blocked by networks or cookie settings.

"use client";

import { ExternalLink, Play } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";

interface VideoEmbedProps {
  src: string;
  title: string;
  /** Render a native <video> player instead of an iframe (direct file URLs). */
  direct?: boolean;
  allow?: string;
  fallbackHref?: string;
  className?: string;
}

export function VideoEmbed({ src, title, direct, allow, fallbackHref, className }: VideoEmbedProps) {
  const { t } = useTranslation();

  return (
    <div className={`relative overflow-hidden ${className ?? ""}`}>
      {/* Skeleton lives behind the player: visible until the provider paints,
          and again as a styled backdrop if the embed never loads. */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black text-white/60 text-[9px] uppercase tracking-widest font-mono">
        <Play size={18} className="text-[var(--gold)]" />
        <span className="animate-pulse">{t("pdp.videoLoading", "Loading video...")}</span>
      </div>

      {direct ? (
        <video
          src={src}
          controls
          playsInline
          loop
          className="relative w-full h-full border-0 z-10 object-cover"
        />
      ) : (
        <iframe
          src={src}
          title={title}
          allow={allow}
          allowFullScreen
          className="relative w-full h-full border-0 z-10"
        />
      )}

      {fallbackHref && (
        <a
          href={fallbackHref}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-2 right-2 z-20 flex items-center gap-1 rounded-full bg-black/75 backdrop-blur-md border border-white/20 px-2.5 py-1 text-[8px] font-bold uppercase tracking-widest text-white/80 hover:text-[var(--gold)] hover:border-[var(--gold)]/50 transition-colors"
        >
          <ExternalLink size={9} />
          {t("pdp.videoWatchDirect", "Video not playing? Open it directly")}
        </a>
      )}
    </div>
  );
}
