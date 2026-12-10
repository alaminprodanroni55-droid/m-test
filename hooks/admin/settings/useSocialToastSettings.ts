"use client";

// Per-section hook for the social proof toast block. It owns the toast
// settings state, its hydration from the stored settings and the payload
// slice submitted to /api/admin/settings.

import { useEffect, useState } from "react";

import type { StoreSettings } from "@/types/ecommerce";

export function useSocialToastSettings(storeSettings: StoreSettings | null) {
  const [enableSocialToast, setEnableSocialToast] = useState(true);
  const [socialToastMode, setSocialToastMode] = useState<"real" | "demo">("real");
  const [socialToastInterval, setSocialToastInterval] = useState<number>(15);
  const [socialToastNames, setSocialToastNames] = useState("Rahat, Tanvir, Sofia, James, Sarah, Amina");
  const [socialToastCities, setSocialToastCities] = useState("Dhaka, Chittagong, New York, London, Sylhet");

  useEffect(() => {
    if (!storeSettings) return;
    setEnableSocialToast(storeSettings.enableSocialToast !== false);
    setSocialToastMode(storeSettings.socialToastMode || "real");
    setSocialToastInterval(storeSettings.socialToastInterval || 15);
    setSocialToastNames(storeSettings.socialToastNames || "Rahat, Tanvir, Sofia, James, Sarah, Amina");
    setSocialToastCities(storeSettings.socialToastCities || "Dhaka, Chittagong, New York, London, Sylhet");
  }, [storeSettings]);

  const socialToastPayload = {
    enableSocialToast,
    socialToastMode,
    socialToastInterval: Number(socialToastInterval || 15),
    socialToastNames,
    socialToastCities,
  };

  return {
    enableSocialToast,
    setEnableSocialToast,
    socialToastMode,
    setSocialToastMode,
    socialToastInterval,
    setSocialToastInterval,
    socialToastNames,
    setSocialToastNames,
    socialToastCities,
    setSocialToastCities,
    socialToastPayload,
  };
}
