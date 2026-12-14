// lib/remote-image.ts
//
// Decides whether an admin-supplied image URL can safely go through
// next/image. next/image throws at render time for hosts missing from
// next.config.js images.remotePatterns, so an arbitrary URL pasted into the
// Page Manager hero field would otherwise take the whole page down. Callers
// fall back to a plain <img> tag when this returns false — the image still
// renders, just without Next's optimizer.

export const REMOTE_IMAGE_HOST_PATTERNS: ReadonlyArray<{ protocol: string; hostname: string }> = [
  { protocol: "https", hostname: "images.unsplash.com" },
  { protocol: "https", hostname: "assets.mixkit.co" },
  { protocol: "https", hostname: "res.cloudinary.com" },
  { protocol: "https", hostname: "*.supabase.co" },
  { protocol: "https", hostname: "lh3.googleusercontent.com" },
  { protocol: "https", hostname: "api.qrserver.com" },
];

function hostnameAllowed(hostname: string): boolean {
  return REMOTE_IMAGE_HOST_PATTERNS.some((pattern) => {
    if (pattern.hostname.startsWith("*.")) {
      const suffix = pattern.hostname.slice(1);
      return hostname.endsWith(suffix) && hostname.length > suffix.length;
    }
    return hostname === pattern.hostname;
  });
}

// True when next/image can optimize the given src without throwing:
// root-relative local paths always qualify; absolute URLs must be https and
// point at a host configured in next.config.js images.remotePatterns.
export function canUseNextImage(src: string | null | undefined): boolean {
  if (!src) return false;
  if (src.startsWith("/") && !src.startsWith("//")) return true;

  try {
    const url = new URL(src);
    return url.protocol === "https:" && hostnameAllowed(url.hostname);
  } catch {
    return false;
  }
}
