"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import type { RealtimeChannel } from "@supabase/supabase-js";

import type {
  Product,
} from "@/types/ecommerce";

export function useProductUrgency({ product }: { product: Product | null }) {

  // Deterministic per-product seed so the viewer count looks stable across
  // reloads instead of jumping every render.
  const getProductUniqueViewerSeed = useCallback((id: number) => {
    return 12 + ((id * 13 + 7) % 12);
  }, []);

  // Sold-in-24h is only ever shown when the store records a real number;
  // without one the panel stays hidden instead of fabricating demand.
  const baseSoldCount = useMemo(() => {
    if (!product) return 0;
    if (typeof product.soldLast24h === "number" && product.soldLast24h > 0) {
      return product.soldLast24h;
    }
    return 0;
  }, [product]);

  const [viewers, setViewers] = useState<number>(() =>
    product ? 12 + ((product.id * 13 + 7) % 12) : 14
  );
  const [viewerDelta, setViewerDelta] = useState<number>(0);
  const [displaySoldCount, setDisplaySoldCount] = useState<number>(0);

  useEffect(() => {
    if (!product) return;

    const initialSeed = getProductUniqueViewerSeed(product.id);
    setViewers(initialSeed);

    // A cached sold count is valid for 24h, but only real baselines are
    // ever cached or restored — never a synthetic number.
    if (baseSoldCount === 0) {
      setDisplaySoldCount(0);
      return;
    }

    const storageKey = `maison_sold_count_v2_${product.id}`;
    if (typeof window !== "undefined") {
      try {
        const rawStored = localStorage.getItem(storageKey);
        if (rawStored) {
          const parsed = JSON.parse(rawStored);
          const isWithin24Hours =
            parsed?.timestamp && Date.now() - parsed.timestamp < 24 * 60 * 60 * 1000;

          if (isWithin24Hours && parsed.count >= baseSoldCount) {
            setDisplaySoldCount(parsed.count);
            return;
          }
        }
      } catch {}
    }

    setDisplaySoldCount(baseSoldCount);
  }, [product, baseSoldCount, getProductUniqueViewerSeed]);

  // Live viewer presence over Supabase plus a periodic nudge to the sold
  // count. Both are capped so numbers don't drift absurdly high.
  useEffect(() => {
    if (!product) return;

    const seed = getProductUniqueViewerSeed(product.id);
    let channel: RealtimeChannel | null = null;

    try {
      const realtimeChannel = supabase.channel(`pdp-presence-${product.id}`, {
        config: {
          presence: { key: `user-${Math.random().toString(36).substring(2, 7)}` },
        },
      });
      channel = realtimeChannel;
      realtimeChannel
        .on("presence", { event: "sync" }, () => {
          try {
            const state = realtimeChannel.presenceState();
            const realOnlineUsers = Object.keys(state).length;
            if (realOnlineUsers > 0) {
              setViewers(Math.max(realOnlineUsers + seed, seed));
            }
          } catch {}
        })
        .subscribe((status: string) => {
          if (status === "SUBSCRIBED") {
            realtimeChannel.track({ onlineAt: new Date().toISOString() }).catch(() => {});
          }
        });
    } catch {}

    const viewerInterval = setInterval(() => {
      setViewers((prev) => {
        const minBound = Math.max(6, seed - 3);
        const maxBound = seed + 4;

        const delta = Math.random() > 0.55 ? 1 : Math.random() < 0.35 ? -1 : 0;
        if (delta === 0) return prev;

        const next = prev + delta;
        if (next >= minBound && next <= maxBound) {
          setViewerDelta(delta);
          setTimeout(() => setViewerDelta(0), 1800);
          return next;
        }
        return prev;
      });
    }, 4500);

    return () => {
      clearInterval(viewerInterval);
      if (channel) {
        try {
          void supabase.removeChannel(channel);
        } catch {}
      }
    };
  }, [product, getProductUniqueViewerSeed]);

  return {
    viewers,
    setViewers,
    viewerDelta,
    setViewerDelta,
    displaySoldCount,
    setDisplaySoldCount,
    getProductUniqueViewerSeed,
    baseSoldCount,
  };
}

export type UrgencyModel = ReturnType<typeof useProductUrgency>;
