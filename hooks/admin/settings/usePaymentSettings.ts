"use client";

// Per-section hook for the Stripe gateway keys block. It owns the payment
// config state, its hydration from the stored settings and the payload slice
// submitted to /api/admin/settings; secret fields are declared through
// pickSecretFields so the tab shell never handles them directly.

import { useEffect, useState } from "react";

import type { PaymentConfigState } from "@/components/admin/settings/PaymentKeys";
import { pickSecretFields } from "@/lib/secret-fields";
import type { StoreSettings } from "@/types/ecommerce";

export function usePaymentSettings(storeSettings: StoreSettings | null) {
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfigState>({
    stripePublishableKey: "",
    stripeSecretKey: "",
    stripeSecretKeyConfigured: false,
    stripeWebhookSecret: "",
    stripeWebhookSecretConfigured: false,
  });
  const [isTestingStripe, setIsTestingStripe] = useState(false);
  const [stripeTestResult, setStripeTestResult] = useState("");

  useEffect(() => {
    if (!storeSettings?.paymentConfig) return;
    const pc = storeSettings.paymentConfig;
    setPaymentConfig((prev) => ({
      ...prev,
      stripePublishableKey: pc.stripePublishableKey || "",
      stripeSecretKey: "",
      stripeSecretKeyConfigured: Boolean(pc.stripeSecretKeyConfigured),
      stripeWebhookSecret: "",
      stripeWebhookSecretConfigured: Boolean(pc.stripeWebhookSecretConfigured),
    }));
  }, [storeSettings]);

  const paymentPayload = {
    stripePublishableKey: paymentConfig.stripePublishableKey,
    ...pickSecretFields("paymentConfig", paymentConfig),
  };

  return {
    paymentConfig,
    setPaymentConfig,
    isTestingStripe,
    setIsTestingStripe,
    stripeTestResult,
    setStripeTestResult,
    paymentPayload,
  };
}
