// components/admin/dashboard/ShippingPanel.tsx
//
// Shipping zone management surface. The zones state is shared with the
// invoice modal, so the hook lives in the dashboard parent and the full
// hook bundle is passed down as a typed `api` object.

"use client";

import { useFeedback } from "@/context/FeedbackContext";
import type { useAdminZonesCoupons } from "@/hooks/admin/useAdminZonesCoupons";

import { ShippingTab } from "@/components/admin/dashboard/tabRegistry";

export const ShippingPanel = ({ api }: { api: ReturnType<typeof useAdminZonesCoupons> }) => {
  const { showToast } = useFeedback();

  return (
    <ShippingTab
      editingZone={api.editingZone}
      handleCreateZone={api.handleCreateZone}
      handleEditZoneClick={api.handleEditZoneClick}
      newZoneName={api.newZoneName}
      newZoneShipping={api.newZoneShipping}
      newZoneTax={api.newZoneTax}
      setEditingZone={api.setEditingZone}
      setNewZoneName={api.setNewZoneName}
      setNewZoneShipping={api.setNewZoneShipping}
      setNewZoneTax={api.setNewZoneTax}
      showToast={showToast}
      shippingZones={api.shippingZones}
      deleteShippingZone={api.deleteShippingZone}
    />
  );
};
