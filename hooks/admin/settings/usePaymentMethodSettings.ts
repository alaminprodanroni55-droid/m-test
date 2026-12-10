"use client";

// Per-section hook for the payment gateways block (online payment, MFS,
// bank wire and cash on delivery toggles). It owns the toggle state, its
// hydration from the stored settings and the payload slice submitted to
// /api/admin/settings.

import { useEffect, useState } from "react";

import type { StoreSettings } from "@/types/ecommerce";

export function usePaymentMethodSettings(storeSettings: StoreSettings | null) {
  const [enableOnlinePayment, setEnableOnlinePayment] = useState(true);
  const [onlinePaymentTitle, setOnlinePaymentTitle] = useState("Card & Online Payment");
  const [onlinePaymentMethodsText, setOnlinePaymentMethodsText] = useState(
    "Visa, Mastercard, Amex, PayPal, Apple Pay, Google Pay"
  );
  const [enableMfs, setEnableMfs] = useState(true);
  const [enableBankWire, setEnableBankWire] = useState(true);
  const [enableCod, setEnableCod] = useState(true);

  useEffect(() => {
    if (!storeSettings) return;
    setEnableOnlinePayment(storeSettings.enableOnlinePayment !== false);
    setOnlinePaymentTitle(storeSettings.onlinePaymentTitle || "Card & Online Payment");
    setOnlinePaymentMethodsText(
      storeSettings.onlinePaymentMethodsText ||
      "Visa, Mastercard, Amex, PayPal, Apple Pay, Google Pay"
    );
    setEnableMfs(storeSettings.enableMfs !== false);
    setEnableBankWire(storeSettings.enableBankWire !== false);
    setEnableCod(storeSettings.enableCod !== false);
  }, [storeSettings]);

  const paymentMethodPayload = {
    enableOnlinePayment,
    onlinePaymentTitle,
    onlinePaymentMethodsText,
    enableMfs,
    enableBankWire,
    enableCod,
  };

  return {
    enableOnlinePayment,
    setEnableOnlinePayment,
    onlinePaymentTitle,
    setOnlinePaymentTitle,
    onlinePaymentMethodsText,
    setOnlinePaymentMethodsText,
    enableMfs,
    setEnableMfs,
    enableBankWire,
    setEnableBankWire,
    enableCod,
    setEnableCod,
    paymentMethodPayload,
  };
}
