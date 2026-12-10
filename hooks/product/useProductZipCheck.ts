"use client";

import type React from "react";
import { useState } from "react";
import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";

import type {
  StoreSettings,
} from "@/types/ecommerce";

export function useProductZipCheck({ storeSettings, currency }: { storeSettings: StoreSettings | null; currency: string }) {

  const { shippingZones } = useProducts();
  const { showToast } = useFeedback();
  const { t, language } = useTranslation();

  const dateLocale = language === "bn" ? "bn-BD" : language === "ar" ? "ar-EG" : "en-US";

  const [zipCodeInput, setZipCodeInput] = useState("");
  const [zipCheckResult, setZipCheckResult] = useState<string | null>(null);

  // Manual zip/city lookup. If the input matches a shipping zone we use that
  // zone's delivery window; otherwise we fall back to the global defaults.
  const handleZipCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const q = zipCodeInput.trim().toLowerCase();

    if (!q || q.length < 3) {
      showToast(t("pdp.zipInvalidToast", "Please enter a valid city, area or postal code."), "error");
      setZipCheckResult(null);
      return;
    }

    const matchedZone = (shippingZones || []).find(
      (z) =>
        z.regionName.toLowerCase().includes(q) ||
        q.includes(z.regionName.toLowerCase())
    );

    const cutoff = Number(storeSettings?.deliveryCutoffHour ?? 17);
    const now = new Date();
    const dispatchDate = new Date(now);
    if (now.getHours() >= cutoff) {
      dispatchDate.setDate(dispatchDate.getDate() + 1);
    }
    while (dispatchDate.getDay() === 6 || dispatchDate.getDay() === 0) {
      dispatchDate.setDate(dispatchDate.getDate() + 1);
    }

    const addBusinessDays = (startDate: Date, days: number) => {
      const d = new Date(startDate);
      let count = 0;
      while (count < days) {
        d.setDate(d.getDate() + 1);
        if (d.getDay() !== 6 && d.getDay() !== 0) count++;
      }
      return d;
    };

    const formatDate = (d: Date) =>
      d.toLocaleDateString(dateLocale, { weekday: "short", month: "short", day: "numeric" });

    if (matchedZone) {
      const minD = Number(matchedZone.deliveryDaysMin ?? 2);
      const maxD = Number(matchedZone.deliveryDaysMax ?? Math.max(minD + 1, 3));

      const zoneStart = addBusinessDays(dispatchDate, minD);
      const zoneEnd = addBusinessDays(dispatchDate, maxD);
      const zoneDates = `${formatDate(zoneStart)} - ${formatDate(zoneEnd)}`;
      const chargeText = matchedZone.shippingCharge === 0 ? t("pdp.freeLabel", "FREE") : `${currency}${matchedZone.shippingCharge}`;

      setZipCheckResult(
        t("pdp.zipZoneResult", "📍 Verified Zone [{region}]: Estimated Arrival {dates} ({min}-{max} Business Days) · Delivery: {charge}")
          .replace("{region}", matchedZone.regionName)
          .replace("{dates}", zoneDates)
          .replace("{min}", String(minD))
          .replace("{max}", String(maxD))
          .replace("{charge}", chargeText)
      );
      showToast(t("pdp.locationVerifiedToast", "Location verified for {region}!").replace("{region}", matchedZone.regionName), "success");
    } else {
      const globalMin = Number(storeSettings?.deliveryStartDays ?? 3);
      const globalMax = Number(storeSettings?.deliveryEndDays ?? 5);

      const defStart = addBusinessDays(dispatchDate, globalMin);
      const defEnd = addBusinessDays(dispatchDate, globalMax);
      const defDates = `${formatDate(defStart)} - ${formatDate(defEnd)}`;

      setZipCheckResult(
        t("pdp.zipDefaultResult", "🚛 Standard Freight: Expected Arrival {dates} ({min}-{max} Business Days) for \"{zip}\"")
          .replace("{dates}", defDates)
          .replace("{min}", String(globalMin))
          .replace("{max}", String(globalMax))
          .replace("{zip}", zipCodeInput.toUpperCase())
      );
      showToast(t("pdp.standardTimelineToast", "Standard regional timeline applied."), "info");
    }
  };

  return {
    zipCodeInput,
    setZipCodeInput,
    zipCheckResult,
    setZipCheckResult,
    handleZipCheck,
  };
}

export type ZipModel = ReturnType<typeof useProductZipCheck>;
