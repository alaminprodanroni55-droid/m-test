"use client";

// Per-section hook for the Co-Shopping Lounge toggle. It owns the hydration
// from the stored statsConfig blob and the coShopping portion of the
// statsConfig payload — the same pattern useWalletSettings uses, so the two
// slices never overwrite each other (the parent spreads both into one JSON).

import { useEffect, useState } from "react";

import type { StoreSettings } from "@/types/ecommerce";

function parseStatsConfig(config: StoreSettings["statsConfig"]): Record<string, unknown> {
  if (!config) return {};
  try {
    const parsed = typeof config === "string" ? JSON.parse(config) : config;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch (e) {
    console.warn("[useCoShoppingSettings] Failed to parse statsConfig:", e);
    return {};
  }
}

export function useCoShoppingSettings(storeSettings: StoreSettings | null) {
  const [coShoppingEnabled, setCoShoppingEnabled] = useState<boolean>(true);

  useEffect(() => {
    if (!storeSettings?.statsConfig) return;
    const parsed = parseStatsConfig(storeSettings.statsConfig);
    if (parsed.coShoppingEnabled !== undefined) setCoShoppingEnabled(parsed.coShoppingEnabled !== false);
  }, [storeSettings]);

  const coShoppingPayload = {
    coShoppingEnabled,
  };

  return {
    coShoppingEnabled,
    setCoShoppingEnabled,
    coShoppingPayload,
  };
}
