// components/admin/dashboard/StatsConfigPanel.tsx
//
// Homepage stats configuration surface. Owns its data hook so the
// dashboard parent stays slim; the hook stays mounted (state preserved
// across tab switches) while inactive tabs render nothing.

"use client";

import { useAdminStatsConfig } from "@/hooks/admin/useAdminStatsConfig";

import { StatsConfigTab } from "@/components/admin/dashboard/tabRegistry";

export const StatsConfigPanel = ({ active }: { active: boolean }) => {
  const {
    adminStats,
    setAdminStats,
    isSavingStats,
    handleSaveStats,
    isStatsDirty,
  } = useAdminStatsConfig();

  if (!active) return null;

  return (
    <StatsConfigTab
      adminStats={adminStats}
      handleSaveStats={handleSaveStats}
      isSavingStats={isSavingStats}
      isStatsDirty={isStatsDirty}
      setAdminStats={setAdminStats}
    />
  );
};
