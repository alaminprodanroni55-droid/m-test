"use client";

import { useCallback, useRef } from "react";

/**
 * Returns a stable function identity whose invocation always calls the latest
 * render's implementation (the "latest ref" / useEffectEvent pattern).
 *
 * Use it for one-shot effects (mount/session-triggers) that read values which
 * must stay current but must not re-trigger the effect. Because the returned
 * identity never changes, it can safely appear in dependency arrays.
 */
export function useStableCallback<Args extends unknown[], R>(fn: (...args: Args) => R) {
  const ref = useRef(fn);
  ref.current = fn;
  return useCallback((...args: Args): R => ref.current(...args), []);
}
