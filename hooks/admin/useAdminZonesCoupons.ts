"use client";

import type React from "react";
import { useState } from "react";

import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";

import type {
  AdminCoupon,
  AdminShippingZone
} from "@/types/admin";

export function useAdminZonesCoupons() {

  const { addShippingZone, updateShippingZone, coupons, addCoupon, updateCoupon, shippingZones, deleteShippingZone, deleteCoupon } = useProducts();
  const { showToast, showConfirm } = useFeedback();

  // ----- Shipping zones & coupons -----
  const [newZoneName, setNewZoneName] = useState("");
  const [newZoneTax, setNewZoneTax] = useState<number | "">("");
  const [newZoneShipping, setNewZoneShipping] = useState<number | "">("");
  const [editingZone, setEditingZone] = useState<AdminShippingZone | null>(null);

  const [newCouponCode, setNewCouponCode] = useState("");
  const [newDiscountType, setNewDiscountType] = useState<"percentage" | "flat">("percentage");
  const [newCouponValue, setNewCouponValue] = useState<number | "">("");
  const [newMinSubtotal, setNewMinSubtotal] = useState<number | "">("");
  const [editingCoupon, setEditingCoupon] = useState<AdminCoupon | null>(null);

  const handleEditZoneClick = (zone: AdminShippingZone) => {
    setEditingZone(zone);
    setNewZoneName(zone.regionName);
    setNewZoneTax(zone.taxRate);
    setNewZoneShipping(zone.shippingCharge);
  };

  // `extraData` lets the ShippingTab override the default 2–3 day delivery window.
  const handleCreateZone = async (e: React.FormEvent, extraData?: { deliveryDaysMin: number; deliveryDaysMax: number }) => {
    e.preventDefault();
    const regionName = newZoneName.trim();
    if (!regionName || newZoneTax === "" || newZoneShipping === "") {
      showToast("Please complete all regional configuration fields.", "error");
      return;
    }
    const taxRate = Number(newZoneTax);
    const shippingCharge = Number(newZoneShipping);
    if (taxRate < 0 || taxRate > 100 || shippingCharge < 0) {
      showToast("Tax rate must be 0-100 and shipping charge cannot be negative.", "error");
      return;
    }
    const deliveryDaysMin = extraData?.deliveryDaysMin ?? 2;
    const deliveryDaysMax = extraData?.deliveryDaysMax ?? 3;
    if (deliveryDaysMax < deliveryDaysMin) {
      showToast("Max delivery days cannot be earlier than min delivery days.", "error");
      return;
    }
    const duplicate = shippingZones.some(
      (z) => z.id !== editingZone?.id && z.regionName.trim().toLowerCase() === regionName.toLowerCase()
    );
    if (duplicate) {
      showToast(`A zone named "${regionName}" already exists.`, "error");
      return;
    }
    const zonePayload = {
      regionName,
      taxRate,
      shippingCharge,
      deliveryDaysMin,
      deliveryDaysMax,
    };
    if (editingZone) {
      const ok = await updateShippingZone(editingZone.id, zonePayload);
      if (!ok) {
        showToast("Failed to update the shipping zone. Please try again.", "error");
        return;
      }
      showToast("Regional configuration updated successfully.", "success");
      setEditingZone(null);
    } else {
      const ok = await addShippingZone(zonePayload);
      if (!ok) {
        showToast("Failed to save the shipping zone. Please try again.", "error");
        return;
      }
      showToast("Regional shipping & tax configuration saved.", "success");
    }
    setNewZoneName("");
    setNewZoneTax("");
    setNewZoneShipping("");
  };

  // Deletion is permanent, so it always asks for confirmation first and only
  // reports success when the server actually removed the row.
  const handleDeleteZone = (zone: AdminShippingZone) => {
    showConfirm({
      title: "Delete shipping zone?",
      message: `"${zone.regionName}" will be permanently removed from checkout calculations. This cannot be undone.`,
      onConfirm: async () => {
        const ok = await deleteShippingZone(zone.id);
        showToast(
          ok ? "Shipping zone deleted." : "Failed to delete the shipping zone. Please try again.",
          ok ? "info" : "error"
        );
      },
    });
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = newCouponCode.toUpperCase().trim();
    if (code.length < 3 || newCouponValue === "" || newMinSubtotal === "") {
      showToast("Please provide a code of at least 3 characters, a discount value, and a minimum subtotal.", "error");
      return;
    }

    const value = Number(newCouponValue);
    const minSubtotal = Number(newMinSubtotal);
    if (value <= 0 || minSubtotal < 0) {
      showToast("Discount value must be positive and minimum subtotal cannot be negative.", "error");
      return;
    }
    if (newDiscountType === "percentage" && value > 100) {
      showToast("Percentage discount cannot exceed 100%.", "error");
      return;
    }

    const duplicate = coupons.some(
      (c) => c.id !== editingCoupon?.id && c.code.toUpperCase().trim() === code
    );
    if (duplicate) {
      showToast(`A coupon with code "${code}" already exists.`, "error");
      return;
    }

    const couponPayload = {
      code,
      discountType: newDiscountType,
      value,
      minSubtotal
    };

    if (editingCoupon) {
      const success = await updateCoupon(editingCoupon.id, couponPayload);
      if (!success) {
        showToast("Failed to update the coupon. Please try again.", "error");
        return;
      }
      showToast("Coupon updated successfully in database.", "success");
      setEditingCoupon(null);
    } else {
      const success = await addCoupon(couponPayload);
      if (!success) {
        showToast("Failed to publish the coupon. The code may already exist.", "error");
        return;
      }
      showToast("Dynamic promo code published to database.", "success");
    }
    setNewCouponCode("");
    setNewCouponValue("");
    setNewMinSubtotal("");
  };

  // Deletion is permanent, so it always asks for confirmation first and only
  // reports success when the server actually removed the row.
  const handleDeleteCoupon = (coupon: AdminCoupon) => {
    showConfirm({
      title: "Delete promo code?",
      message: `"${coupon.code}" will be permanently removed from checkout. This cannot be undone.`,
      onConfirm: async () => {
        const ok = await deleteCoupon(coupon.id);
        showToast(
          ok ? "Coupon deleted successfully." : "Failed to delete the coupon. Please try again.",
          ok ? "info" : "error"
        );
      },
    });
  };

  const handleEditCouponClick = (coupon: AdminCoupon) => {
    setEditingCoupon(coupon);
    setNewCouponCode(coupon.code);
    setNewDiscountType(coupon.discountType);
    setNewCouponValue(coupon.value);
    setNewMinSubtotal(coupon.minSubtotal);
  };

  return {
    newZoneName,
    setNewZoneName,
    newZoneTax,
    setNewZoneTax,
    newZoneShipping,
    setNewZoneShipping,
    editingZone,
    setEditingZone,
    newCouponCode,
    setNewCouponCode,
    newDiscountType,
    setNewDiscountType,
    newCouponValue,
    setNewCouponValue,
    newMinSubtotal,
    setNewMinSubtotal,
    editingCoupon,
    setEditingCoupon,
    handleEditZoneClick,
    handleCreateZone,
    handleDeleteZone,
    handleCreateCoupon,
    handleEditCouponClick,
    handleDeleteCoupon,
    addShippingZone,
    updateShippingZone,
    coupons,
    addCoupon,
    updateCoupon,
    shippingZones,
    deleteShippingZone,
    deleteCoupon,
    showToast,
  };
}
