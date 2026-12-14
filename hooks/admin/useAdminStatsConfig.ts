"use client";

import { useEffect, useRef, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";

import { DEFAULT_STATS, sanitizeStatsCounters } from "@/lib/stats-config";

import type { AdminStatItem } from "@/types/admin";

export function useAdminStatsConfig() {
  const { showToast } = useFeedback();

  // ----- Stats counter -----
  const [adminStats, setAdminStats] = useState<AdminStatItem[]>(() =>
    sanitizeStatsCounters(DEFAULT_STATS)
  );
  const [isSavingStats, setIsSavingStats] = useState(false);
  const savedSnapshotRef = useRef<string>("");

  // Load the saved counters on mount. A failed load is loud so the admin
  // never mistakes the starter template for the saved config and overwrites
  // the real metrics.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch("/api/stats?admin=true");
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok || !Array.isArray(data)) {
          showToast(data?.error || "Failed to load the stats counter configuration.", "error");
          return;
        }
        if (data.length > 0) {
          const sanitized = sanitizeStatsCounters(data);
          if (sanitized.length > 0) {
            setAdminStats(sanitized);
            savedSnapshotRef.current = JSON.stringify(sanitized);
            return;
          }
        }
        // Nothing configured yet — track the starter template as the saved
        // baseline so the dirty badge starts clean.
        savedSnapshotRef.current = JSON.stringify(sanitizeStatsCounters(DEFAULT_STATS));
      } catch {
        if (!cancelled) {
          showToast("Network connection error while loading the stats counter configuration.", "error");
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  const isStatsDirty =
    savedSnapshotRef.current !== JSON.stringify(sanitizeStatsCounters(adminStats));

  const handleSaveStats = async (): Promise<boolean> => {
    const sanitized = sanitizeStatsCounters(adminStats);
    if (sanitized.length === 0) {
      showToast("Add at least one counter with a label before saving.", "error");
      return false;
    }

    setIsSavingStats(true);
    try {
      const res = await fetch("/api/stats", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sanitized),
      });
      const data = await res.json().catch(() => null);

      if (res.ok) {
        savedSnapshotRef.current = JSON.stringify(sanitized);
        showToast("Stats counter metrics updated live!", "success");
        return true;
      }
      showToast(data?.error || data?.message || "Failed to save the stats counter configuration.", "error");
      return false;
    } catch {
      showToast("Connection error with server.", "error");
      return false;
    } finally {
      setIsSavingStats(false);
    }
  };

  return {
    adminStats,
    setAdminStats,
    isSavingStats,
    setIsSavingStats,
    handleSaveStats,
    isStatsDirty,
    showToast,
  };
}
