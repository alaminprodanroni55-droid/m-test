// hooks/useLeaflet.ts
// Shared client hook that robustly provisions Leaflet for interactive maps.
// Leaflet ships as a bundled npm dependency instead of a runtime CDN script,
// so map loading no longer fails when unpkg is blocked, throttled or slow.
// It also carries a hard timeout: if the library chunk cannot load, callers
// receive `error` so they can render a graceful fallback instead of leaving
// the user on an infinite "loading map" spinner.

"use client";

import { useEffect, useState } from "react";
import "leaflet/dist/leaflet.css";
import type * as LeafletNS from "leaflet";

const LOAD_TIMEOUT_MS = 10000;

export type LeafletMap = LeafletNS.Map;
export type LeafletMarker = LeafletNS.Marker;
export type LeafletPolyline = LeafletNS.Polyline;

export function useLeaflet(enabled = true) {
  const [L, setL] = useState<typeof LeafletNS | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    const timer = setTimeout(() => {
      if (!cancelled) setError(true);
    }, LOAD_TIMEOUT_MS);

    (async () => {
      try {
        const mod = await import("leaflet");
        if (cancelled) return;
        clearTimeout(timer);
        const resolved = ((mod as unknown as { default?: typeof mod }).default ?? mod) as typeof LeafletNS;
        setL(resolved);
      } catch {
        if (!cancelled) setError(true);
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, attempt]);

  const retry = () => {
    setError(false);
    setL(null);
    setAttempt((n) => n + 1);
  };

  return { L, isReady: Boolean(L), error, retry };
}
