// lib/arLaunch.ts
//
// Platform helpers for launching native AR experiences.
// - iOS: AR Quick Look via a `rel="ar"` anchor. Per Apple's requirement the
//   anchor must contain a child <img> pointing at the (USDZ-matching) poster,
//   otherwise Safari downloads the file instead of presenting the AR view.
// - Android: Scene Viewer intent (ar_preferred) with a browser_fallback_url so
//   devices without ARCore degrade to the web page instead of failing silently.
// - Deep link: `?ar=1` query param lets a QR code land directly in the AR view.

export function buildSceneViewerIntent(
  gltfUrl: string,
  title: string,
  fallbackUrl?: string
): string {
  const params = `file=${encodeURIComponent(gltfUrl)}&mode=ar_preferred&title=${encodeURIComponent(title)}`;
  const fallback = fallbackUrl
    ? `&browser_fallback_url=${encodeURIComponent(fallbackUrl)}`
    : "";
  return `intent://arvr.google.com/scene-viewer/1.0?${params}${fallback}#Intent;scheme=https;package=com.google.ar.core;action=android.intent.action.VIEW;end;`;
}

export function openArQuickLook(usdzUrl: string, posterUrl?: string): boolean {
  if (typeof document === "undefined") return false;

  const anchor = document.createElement("a");
  anchor.setAttribute("rel", "ar");
  anchor.setAttribute("href", usdzUrl);

  if (posterUrl) {
    const img = document.createElement("img");
    img.src = posterUrl;
    img.alt = "";
    anchor.appendChild(img);
  }

  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return true;
}

export function withQueryParam(rawUrl: string, key: string, value: string): string {
  try {
    const url = new URL(rawUrl);
    url.searchParams.set(key, value);
    return url.toString();
  } catch {
    return rawUrl;
  }
}

export function clearQueryParam(rawUrl: string, key: string): void {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(rawUrl);
    if (!url.searchParams.has(key)) return;
    url.searchParams.delete(key);
    window.history.replaceState(window.history.state, "", url.toString());
  } catch {
    // Non-URL hrefs (hash-only routes etc.) keep the param in place.
  }
}
