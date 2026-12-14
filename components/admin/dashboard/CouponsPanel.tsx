// components/admin/dashboard/CouponsPanel.tsx
//
// Coupon management surface. The coupon state is shared with the
// newsletter config tab, so the hook lives in the dashboard parent and
// the full hook bundle is passed down as a typed `api` object.

"use client";

import type { useAdminZonesCoupons } from "@/hooks/admin/useAdminZonesCoupons";

import { CouponsTab } from "@/components/admin/dashboard/tabRegistry";

export const CouponsPanel = ({ api }: { api: ReturnType<typeof useAdminZonesCoupons> }) => {
  return (
    <CouponsTab
      editingCoupon={api.editingCoupon}
      handleCreateCoupon={api.handleCreateCoupon}
      handleEditCouponClick={api.handleEditCouponClick}
      handleDeleteCoupon={api.handleDeleteCoupon}
      newCouponCode={api.newCouponCode}
      newCouponValue={api.newCouponValue}
      newDiscountType={api.newDiscountType}
      newMinSubtotal={api.newMinSubtotal}
      setEditingCoupon={api.setEditingCoupon}
      setNewCouponCode={api.setNewCouponCode}
      setNewCouponValue={api.setNewCouponValue}
      setNewDiscountType={api.setNewDiscountType}
      setNewMinSubtotal={api.setNewMinSubtotal}
      coupons={api.coupons}
    />
  );
};
