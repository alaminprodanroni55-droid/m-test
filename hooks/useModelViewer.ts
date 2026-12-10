// hooks/useModelViewer.ts
// Shared client hook that provisions Google's <model-viewer> custom element.
// The library ships as a bundled npm dependency instead of a runtime CDN
// script, so the 3D/AR viewer no longer depends on ajax.googleapis.com being
// reachable. A hard timeout guards the chunk load: if it cannot be fetched,
// callers receive `error` and can render a retry fallback instead of leaving
// the poster spinner running forever.

"use client";

import { useEffect, useState } from "react";

const LOAD_TIMEOUT_MS = 10000;

export function useModelViewer(enabled = true) {
  const [isReady, setIsReady] = useState(false);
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
        await import("@google/model-viewer");
        if (cancelled) return;
        clearTimeout(timer);
        setIsReady(true);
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
    setIsReady(false);
    setAttempt((n) => n + 1);
  };

  return { isReady, error, retry };
}
