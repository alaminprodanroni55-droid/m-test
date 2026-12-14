// components/admin/dashboard/OutletsPanel.tsx
//
// Store outlet management surface. The outlets list is shared with the
// product workspace, so the hook lives in the dashboard parent and the
// full hook bundle is passed down as a typed `api` object.

"use client";

import { useFeedback } from "@/context/FeedbackContext";
import type { useAdminOutlets } from "@/hooks/admin/useAdminOutlets";

import { OutletsTab } from "@/components/admin/dashboard/tabRegistry";

export const OutletsPanel = ({ api }: { api: ReturnType<typeof useAdminOutlets> }) => {
  const { showToast, showConfirm } = useFeedback();

  return (
    <OutletsTab
      editingOutlet={api.editingOutlet}
      isLoadingOutlets={api.isLoadingOutlets}
      outletAddress={api.outletAddress}
      outletCity={api.outletCity}
      outletLat={api.outletLat}
      outletLng={api.outletLng}
      outletName={api.outletName}
      outletPhone={api.outletPhone}
      outletsList={api.outletsList}
      setEditingOutlet={api.setEditingOutlet}
      setOutletAddress={api.setOutletAddress}
      setOutletCity={api.setOutletCity}
      setOutletLat={api.setOutletLat}
      setOutletLng={api.setOutletLng}
      setOutletName={api.setOutletName}
      setOutletPhone={api.setOutletPhone}
      setOutletsList={api.setOutletsList}
      showToast={showToast}
      showConfirm={showConfirm}
    />
  );
};
