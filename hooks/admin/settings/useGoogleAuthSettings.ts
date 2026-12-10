"use client";

// Per-section hook for the Google OAuth (social login) block. It owns the
// google auth config state, its hydration from the stored settings and the
// payload slice submitted to /api/admin/settings; the client secret is
// declared through pickSecretFields so the tab shell never handles it directly.

import { useEffect, useState } from "react";

import type { GoogleAuthConfigState } from "@/components/admin/settings/GoogleAuthSection";
import { pickSecretFields } from "@/lib/secret-fields";
import type { StoreSettings } from "@/types/ecommerce";

export function useGoogleAuthSettings(storeSettings: StoreSettings | null) {
  const [googleAuthConfig, setGoogleAuthConfig] = useState<GoogleAuthConfigState>({
    clientId: "",
    googleClientSecret: "",
    googleClientSecretConfigured: false,
  });
  const [isTestingGoogle, setIsTestingGoogle] = useState(false);
  const [googleTestResult, setGoogleTestResult] = useState("");

  useEffect(() => {
    if (!storeSettings?.googleAuthConfig) return;
    const gc = storeSettings.googleAuthConfig;
    setGoogleAuthConfig((prev) => ({
      ...prev,
      clientId: gc.clientId || "",
      googleClientSecret: "",
      googleClientSecretConfigured: Boolean(gc.googleClientSecretConfigured),
    }));
  }, [storeSettings]);

  const googleAuthPayload = {
    clientId: googleAuthConfig.clientId,
    ...pickSecretFields("googleAuthConfig", googleAuthConfig),
  };

  return {
    googleAuthConfig,
    setGoogleAuthConfig,
    isTestingGoogle,
    setIsTestingGoogle,
    googleTestResult,
    setGoogleTestResult,
    googleAuthPayload,
  };
}
