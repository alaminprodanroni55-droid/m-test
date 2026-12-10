"use client";

// Save orchestration hook for the settings tab. It owns the saving flag and
// the PATCH request to /api/admin/settings, while the tab shell stays a pure
// composition of per-section hooks and their payload slices.

import { useState } from "react";

export function useSettingsSave(buildSettingsPayload: () => Record<string, unknown>) {
  const [isSaving, setIsSaving] = useState(false);

  const saveSettings = async (): Promise<boolean> => {
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildSettingsPayload()),
      });
      return res.ok;
    } catch {
      return false;
    }
  };

  return { isSaving, setIsSaving, saveSettings };
}
