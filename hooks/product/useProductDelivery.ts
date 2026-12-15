"use client";

import { useState, useEffect } from "react";

import type {
  StoreSettings,
} from "@/types/ecommerce";

export function useProductDelivery({ storeSettings, language }: { storeSettings: StoreSettings | null; language: string }) {
  const dateLocale = language === "bn" ? "bn-BD" : language === "ar" ? "ar-EG" : "en-US";

  // Delivery estimate, live demand, and client detection.
  const [deliveryCountdown, setDeliveryCountdown] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [estimatedDeliveryDates, setEstimatedDeliveryDates] = useState("");
  const [dispatchText, setDispatchText] = useState("today");

  // Recomputes dispatch countdown and estimated arrival every second.
  // Delivery skips weekends; if the cutoff hour has passed, dispatch rolls
  // to the next business day.
  useEffect(() => {
    const calculateDelivery = () => {
      const cutoff = Number(storeSettings?.deliveryCutoffHour ?? 17);
      const minDays = Number(storeSettings?.deliveryStartDays ?? 2);
      let maxDays = Number(storeSettings?.deliveryEndDays ?? 3);

      if (maxDays < minDays) {
        maxDays = minDays + 1;
      }

      const now = new Date();
      const cutOffTime = new Date(now);
      cutOffTime.setHours(cutoff, 0, 0, 0);

      const dispatchDate = new Date(now);
      if (now.getTime() >= cutOffTime.getTime()) {
        dispatchDate.setDate(dispatchDate.getDate() + 1);
      }

      while (dispatchDate.getDay() === 6 || dispatchDate.getDay() === 0) {
        dispatchDate.setDate(dispatchDate.getDate() + 1);
      }

      const isToday =
        dispatchDate.toDateString() === now.toDateString() &&
        now.getHours() < cutoff;

      const tomorrow = new Date(now);
      tomorrow.setDate(now.getDate() + 1);
      const isTomorrow =
        dispatchDate.toDateString() === tomorrow.toDateString();

      if (isToday) setDispatchText((prev) => (prev === "today" ? prev : "today"));
      else if (isTomorrow) setDispatchText((prev) => (prev === "tomorrow" ? prev : "tomorrow"));
      else {
        const dayNames = Array.from({ length: 7 }, (_, d) =>
          new Date(2024, 0, 7 + d).toLocaleDateString(dateLocale, { weekday: "long" })
        );
        const nextDayName = dayNames[dispatchDate.getDay()];
        setDispatchText((prev) => (prev === nextDayName ? prev : nextDayName));
      }

      const targetCutoff = new Date(dispatchDate);
      targetCutoff.setHours(cutoff, 0, 0, 0);

      let msRemaining = targetCutoff.getTime() - now.getTime();
      if (msRemaining < 0) msRemaining = 0;

      const totalHours = Math.floor(msRemaining / (1000 * 60 * 60));
      const minutes = Math.floor((msRemaining / (1000 * 60)) % 60);
      const seconds = Math.floor((msRemaining / 1000) % 60);

      // Functional updates keep the per-second tick from re-rendering the
      // PDP when nothing visible actually changed.
      setDeliveryCountdown((prev) =>
        prev.hours === totalHours && prev.minutes === minutes && prev.seconds === seconds
          ? prev
          : { hours: totalHours, minutes, seconds }
      );

      const addBusinessDays = (startDate: Date, daysToAdd: number) => {
        const tempDate = new Date(startDate);
        let addedDays = 0;
        while (addedDays < daysToAdd) {
          tempDate.setDate(tempDate.getDate() + 1);
          if (tempDate.getDay() !== 6 && tempDate.getDay() !== 0) {
            addedDays++;
          }
        }
        return tempDate;
      };

      const deliveryStart = addBusinessDays(dispatchDate, minDays);
      const deliveryEnd = addBusinessDays(dispatchDate, maxDays);

      const formatDate = (d: Date) =>
        d.toLocaleDateString(dateLocale, {
          weekday: "short",
          month: "short",
          day: "numeric",
        });

      const estimatedDates = `${formatDate(deliveryStart)} - ${formatDate(deliveryEnd)}`;
      setEstimatedDeliveryDates((prev) => (prev === estimatedDates ? prev : estimatedDates));
    };

    calculateDelivery();
    const interval = setInterval(calculateDelivery, 1000);
    return () => clearInterval(interval);
  }, [
    storeSettings?.deliveryCutoffHour,
    storeSettings?.deliveryStartDays,
    storeSettings?.deliveryEndDays,
    language,
    dateLocale,
  ]);

  return {
    deliveryCountdown,
    setDeliveryCountdown,
    estimatedDeliveryDates,
    setEstimatedDeliveryDates,
    dispatchText,
    setDispatchText,
  };
}

export type DeliveryModel = ReturnType<typeof useProductDelivery>;
