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
  const { showToast } = useFeedback();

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
  const handleCreateZone = (e: React.FormEvent, extraData?: { deliveryDaysMin: number; deliveryDaysMax: number }) => {
    e.preventDefault();
    if (!newZoneName || newZoneTax === "" || newZoneShipping === "") {
      showToast("Please complete all regional configuration fields.", "error");
      return;
    }
    const zonePayload = {
      regionName: newZoneName,
      taxRate: Number(newZoneTax),
      shippingCharge: Number(newZoneShipping),
      deliveryDaysMin: extraData?.deliveryDaysMin ?? 2,
      deliveryDaysMax: extraData?.deliveryDaysMax ?? 3,
    };
    if (editingZone) {
      updateShippingZone(editingZone.id, zonePayload);
      showToast("Regional configuration updated successfully.", "success");
      setEditingZone(null);
    } else {
      addShippingZone(zonePayload);
      showToast("Regional shipping & tax configuration saved.", "success");
    }
    setNewZoneName("");
    setNewZoneTax("");
    setNewZoneShipping("");
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponCode || newCouponValue === "" || newMinSubtotal === "") {
      showToast("Please complete all coupon fields.", "error");
      return;
    }

    const couponPayload = {
      code: newCouponCode.toUpperCase().trim(),
      discountType: newDiscountType,
      value: Number(newCouponValue),
      minSubtotal: Number(newMinSubtotal)
    };

    if (editingCoupon) {
      const success = await updateCoupon(editingCoupon.id, couponPayload);
      if (success) {
        showToast("Coupon updated successfully in database.", "success");
        setEditingCoupon(null);
        setNewCouponCode("");
        setNewCouponValue("");
        setNewMinSubtotal("");
      }
    } else {
      const success = await addCoupon(couponPayload);
      if (success) {
        showToast("Dynamic promo code published to database.", "success");
        setNewCouponCode("");
        setNewCouponValue("");
        setNewMinSubtotal("");
      }
    }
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
    handleCreateCoupon,
    handleEditCouponClick,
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
