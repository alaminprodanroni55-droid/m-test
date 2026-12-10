"use client";

// Per-section hook for the bank wire transfer block. It owns the bank
// details state, its hydration from the stored settings and the payload
// slice submitted to /api/admin/settings.

import { useEffect, useState } from "react";

import type { StoreSettings } from "@/types/ecommerce";

export function useBankWireSettings(storeSettings: StoreSettings | null) {
  const [bankName, setBankName] = useState<string>("");
  const [bankAccName, setBankAccName] = useState<string>("");
  const [bankAccNumber, setBankAccNumber] = useState<string>("");
  const [bankRoutingSwift, setBankRoutingSwift] = useState<string>("");
  const [bankInstructions, setBankInstructions] = useState<string>("");

  useEffect(() => {
    if (!storeSettings) return;
    setBankName(storeSettings.bankName || "");
    setBankAccName(storeSettings.bankAccName || "");
    setBankAccNumber(storeSettings.bankAccNumber || "");
    setBankRoutingSwift(storeSettings.bankRoutingSwift || "");
    setBankInstructions(storeSettings.bankInstructions || "");
  }, [storeSettings]);

  const bankWirePayload = {
    bankName,
    bankAccName,
    bankAccNumber,
    bankRoutingSwift,
    bankInstructions,
  };

  return {
    bankName,
    setBankName,
    bankAccName,
    setBankAccName,
    bankAccNumber,
    setBankAccNumber,
    bankRoutingSwift,
    setBankRoutingSwift,
    bankInstructions,
    setBankInstructions,
    bankWirePayload,
  };
}
