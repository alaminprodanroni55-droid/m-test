// components/ui/SmartImage.tsx
// Storefront image element that upgrades whitelisted, optimizable sources to
// next/image (AVIF/WebP resizing) and falls back to a native <img> for
// arbitrary admin-supplied URLs (trust badges, payment logos, QR codes),
// so a host outside next.config.js remotePatterns degrades gracefully
// instead of crashing at runtime.
// Fill mode (default) needs a positioned, sized parent; width + height tags a
// fixed-content-box slot where object-cover/contain keeps the ratio safe.

import Image from "next/image";
import type { CSSProperties, ReactEventHandler } from "react";

const OPTIMIZED_HOSTS = new Set([
  "images.unsplash.com",
  "assets.mixkit.co",
  "res.cloudinary.com",
  "lh3.googleusercontent.com",
  "api.qrserver.com",
]);

function isOptimizable(src: string): boolean {
  try {
    if (src.startsWith("/") && !src.startsWith("//")) return true;
    const url = new URL(src);
    if (url.protocol !== "https:") return false;
    return OPTIMIZED_HOSTS.has(url.hostname) || url.hostname.endsWith(".supabase.co");
  } catch {
    return false;
  }
}

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  style?: CSSProperties;
  width?: number;
  height?: number;
  priority?: boolean;
  onError?: ReactEventHandler<HTMLImageElement>;
}

export default function SmartImage({ src, alt, className, sizes, style, width, height, priority, onError }: SmartImageProps) {
  if (!isOptimizable(src)) {
    return (
      <img
        loading="lazy"
        decoding="async"
        src={src}
        alt={alt}
        style={style}
        onError={onError}
        className={className}
      />
    );
  }

  if (width && height) {
    return (
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        priority={priority}
        style={style}
        onError={onError}
        className={className}
      />
    );
  }

  return (
    <Image src={src} alt={alt} fill sizes={sizes} priority={priority} onError={onError} style={style} className={className} />
  );
}
