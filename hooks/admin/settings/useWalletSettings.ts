"use client";

// Per-section hook for the wallet / loyalty block. It owns the wallet state,
// its hydration from the stored statsConfig and the wallet portion of the
// statsConfig payload; campaign timer fields remain in the tab shell because
// they are owned by the parent dashboard.

import { useEffect, useState } from "react";

import type { StoreSettings } from "@/types/ecommerce";

function parseStatsConfig(config: StoreSettings["statsConfig"]): Record<string, unknown> {
  if (!config) return {};
  try {
    const parsed = typeof config === "string" ? JSON.parse(config) : config;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch (e) {
    console.warn("[useWalletSettings] Failed to parse statsConfig:", e);
    return {};
  }
}

export function useWalletSettings(storeSettings: StoreSettings | null) {
  const [walletEnabled, setWalletEnabled] = useState<boolean>(true);
  const [showWalletBanners, setShowWalletBanners] = useState<boolean>(true);
  const [cashbackPercent, setCashbackPercent] = useState<number>(5);
  const [welcomeBonusAmount, setWelcomeBonusAmount] = useState<number>(25);

  useEffect(() => {
    if (!storeSettings?.statsConfig) return;
    const parsed = parseStatsConfig(storeSettings.statsConfig);
    if (parsed.enabled !== undefined) setWalletEnabled(parsed.enabled !== false);
    if (parsed.showBanners !== undefined) setShowWalletBanners(parsed.showBanners !== false);
    if (parsed.cashbackPercent !== undefined) setCashbackPercent(Number(parsed.cashbackPercent));
    if (parsed.welcomeBonus !== undefined) setWelcomeBonusAmount(Number(parsed.welcomeBonus));
  }, [storeSettings]);

  const walletPayload = {
    enabled: walletEnabled,
    showBanners: showWalletBanners,
    cashbackPercent: Number(cashbackPercent),
    welcomeBonus: Number(welcomeBonusAmount),
  };

  return {
    walletEnabled,
    setWalletEnabled,
    showWalletBanners,
    setShowWalletBanners,
    cashbackPercent,
    setCashbackPercent,
    welcomeBonusAmount,
    setWelcomeBonusAmount,
    walletPayload,
  };
}
