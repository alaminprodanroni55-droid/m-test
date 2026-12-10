"use client";

// Per-section hook for the bespoke personalisation block (monogram fee and
// made-to-measure percentage). It owns the state, its hydration from the
// stored settings and the payload slice submitted to /api/admin/settings.

import { useEffect, useState } from "react";

import type { StoreSettings } from "@/types/ecommerce";

export function useBespokeSettings(storeSettings: StoreSettings | null) {
  const [monogramFee, setMonogramFee] = useState<number>(15);
  const [mtmPercent, setMtmPercent] = useState<number>(25);

  useEffect(() => {
    if (!storeSettings) return;
    if (storeSettings.monogramFee !== undefined && storeSettings.monogramFee !== null) {
      setMonogramFee(Number(storeSettings.monogramFee));
    }
    if (storeSettings.mtmPercent !== undefined && storeSettings.mtmPercent !== null) {
      setMtmPercent(Number(storeSettings.mtmPercent));
    }
  }, [storeSettings]);

  const bespokePayload = {
    monogramFee: Number(monogramFee),
    mtmPercent: Number(mtmPercent),
  };

  return {
    monogramFee,
    setMonogramFee,
    mtmPercent,
    setMtmPercent,
    bespokePayload,
  };
}
