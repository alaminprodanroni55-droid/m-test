"use client";

// Save orchestration hook for the settings tab. It owns the saving flag and
// the PATCH request to /api/admin/settings, while the tab shell stays a pure
// composition of per-section hooks and their payload slices. The server's
// error message is surfaced to callers so failure toasts can explain what
// went wrong instead of a generic failure line.

import { useState } from "react";

export interface SaveSettingsResult {
  ok: boolean;
  error?: string;
}

export function useSettingsSave(buildSettingsPayload: () => Record<string, unknown>) {
  const [isSaving, setIsSaving] = useState(false);

  const saveSettings = async (): Promise<SaveSettingsResult> => {
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildSettingsPayload()),
      });
      if (res.ok) return { ok: true };
      const body = await res.json().catch(() => null);
      return {
        ok: false,
        error: typeof body?.error === "string" ? body.error : "Failed to save settings.",
      };
    } catch {
      return { ok: false, error: "Network error while saving settings." };
    }
  };

  return { isSaving, setIsSaving, saveSettings };
}
