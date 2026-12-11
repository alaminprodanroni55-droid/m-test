"use client";

import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";

import type {
  AdminStatItem
} from "@/types/admin";

export function useAdminStatsConfig() {

  const { showToast } = useFeedback();

  // ----- Stats counter -----
  const [adminStats, setAdminStats] = useState<AdminStatItem[]>([
    { id: "stat-1", value: 50000, baseValue: 50000, hybrid: true, label: "VIP Patrons", prefix: "", suffix: "+" },
    { id: "stat-2", value: 120, label: "Countries Delivered", prefix: "", suffix: "+" },
    { id: "stat-3", value: 100, label: "Secure Escrow", prefix: "$", suffix: "M+" },
    { id: "stat-4", value: 30, label: "Years of Heritage", prefix: "", suffix: "+" },
  ]);
  const [isSavingStats, setIsSavingStats] = useState(false);

  useEffect(() => {
    fetch("/api/stats?admin=true")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setAdminStats(data);
      })
      .catch(() => {});
  }, []);

  const handleSaveStats = async () => {
    setIsSavingStats(true);
    try {
      const res = await fetch("/api/stats", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(adminStats),
      });

      if (res.ok) showToast("Stats counter metrics updated live!", "success");
    } catch {} finally {
      setIsSavingStats(false);
    }
  };

  return {
    adminStats,
    setAdminStats,
    isSavingStats,
    setIsSavingStats,
    handleSaveStats,
    showToast,
  };
}
