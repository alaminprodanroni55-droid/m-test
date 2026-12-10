// components/admin/dashboard/CouponsPanel.tsx
//
// Coupon management surface. The coupon state is shared with the
// newsletter config tab, so the hook lives in the dashboard parent and
// the full hook bundle is passed down as a typed `api` object.

"use client";

import { useFeedback } from "@/context/FeedbackContext";
import type { useAdminZonesCoupons } from "@/hooks/admin/useAdminZonesCoupons";

import { CouponsTab } from "@/components/admin/dashboard/tabRegistry";

export const CouponsPanel = ({ api }: { api: ReturnType<typeof useAdminZonesCoupons> }) => {
  const { showToast } = useFeedback();

  return (
    <CouponsTab
      editingCoupon={api.editingCoupon}
      handleCreateCoupon={api.handleCreateCoupon}
      handleEditCouponClick={api.handleEditCouponClick}
      newCouponCode={api.newCouponCode}
      newCouponValue={api.newCouponValue}
      newDiscountType={api.newDiscountType}
      newMinSubtotal={api.newMinSubtotal}
      setEditingCoupon={api.setEditingCoupon}
      setNewCouponCode={api.setNewCouponCode}
      setNewCouponValue={api.setNewCouponValue}
      setNewDiscountType={api.setNewDiscountType}
      setNewMinSubtotal={api.setNewMinSubtotal}
      showToast={showToast}
      coupons={api.coupons}
      deleteCoupon={api.deleteCoupon}
    />
  );
};
