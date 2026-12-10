"use client";

// Per-section hook for the Telegram notification block. It owns the telegram
// config state, its hydration from the stored settings and the payload slice
// submitted to /api/admin/settings; secret fields are declared through
// pickSecretFields so the tab shell never handles them directly.

import { useEffect, useState } from "react";

import type { TelegramConfigState } from "@/components/admin/settings/TelegramSection";
import { pickSecretFields } from "@/lib/secret-fields";
import type { StoreSettings } from "@/types/ecommerce";

export function useTelegramSettings(storeSettings: StoreSettings | null) {
  const [telegramConfig, setTelegramConfig] = useState<TelegramConfigState>({
    botToken: "",
    botTokenConfigured: false,
    chatId: "",
  });
  const [isTestingTelegram, setIsTestingTelegram] = useState(false);
  const [telegramTestResult, setTelegramTestResult] = useState("");

  useEffect(() => {
    if (!storeSettings?.telegramConfig) return;
    const tc = storeSettings.telegramConfig;
    setTelegramConfig((prev) => ({
      ...prev,
      botToken: "",
      botTokenConfigured: Boolean(tc.botTokenConfigured),
      chatId: tc.chatId || "",
    }));
  }, [storeSettings]);

  const telegramPayload = {
    chatId: telegramConfig.chatId,
    ...pickSecretFields("telegramConfig", telegramConfig),
  };

  return {
    telegramConfig,
    setTelegramConfig,
    isTestingTelegram,
    setIsTestingTelegram,
    telegramTestResult,
    setTelegramTestResult,
    telegramPayload,
  };
}
