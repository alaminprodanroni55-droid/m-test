"use client";

// Per-section hook for the delivery scheduling block. It owns the delivery
// settings state, its hydration from the stored settings and the payload
// slice submitted to /api/admin/settings.

import { useEffect, useState } from "react";

import type { StoreSettings } from "@/types/ecommerce";

export function useDeliverySettings(storeSettings: StoreSettings | null) {
  const [deliveryCutoffHour, setDeliveryCutoffHour] = useState<number>(17);
  const [deliveryStartDays, setDeliveryStartDays] = useState<number>(2);
  const [deliveryEndDays, setDeliveryEndDays] = useState<number>(3);

  useEffect(() => {
    if (!storeSettings) return;
    setDeliveryCutoffHour(storeSettings.deliveryCutoffHour ?? 17);
    setDeliveryStartDays(storeSettings.deliveryStartDays ?? 2);
    setDeliveryEndDays(storeSettings.deliveryEndDays ?? 3);
  }, [storeSettings]);

  const deliveryPayload = {
    deliveryCutoffHour: Number(deliveryCutoffHour || 17),
    deliveryStartDays: Number(deliveryStartDays || 2),
    deliveryEndDays: Number(deliveryEndDays || 3),
  };

  return {
    deliveryCutoffHour,
    setDeliveryCutoffHour,
    deliveryStartDays,
    setDeliveryStartDays,
    deliveryEndDays,
    setDeliveryEndDays,
    deliveryPayload,
  };
}
