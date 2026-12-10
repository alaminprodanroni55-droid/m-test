"use client";

// Per-section hook for the transactional email settings block. It owns the
// email config state, its hydration from the stored settings and the payload
// slice submitted to /api/admin/settings; secret fields are declared through
// pickSecretFields so the tab shell never handles them directly.

import { useEffect, useState } from "react";

import type { EmailConfigState } from "@/components/admin/settings/EmailSection";
import { pickSecretFields } from "@/lib/secret-fields";
import type { StoreSettings } from "@/types/ecommerce";

export function useEmailSettings(storeSettings: StoreSettings | null) {
  const [emailConfig, setEmailConfig] = useState<EmailConfigState>({
    provider: "resend",
    resendApiKey: "",
    resendApiKeyConfigured: false,
    smtpHost: "",
    smtpPort: 587,
    smtpSecure: false,
    smtpUser: "",
    smtpPassword: "",
    smtpPasswordConfigured: false,
    fromName: "",
    fromAddress: "",
  });
  const [testEmailAddress, setTestEmailAddress] = useState("");
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);

  useEffect(() => {
    if (!storeSettings?.emailConfig) return;
    const ec = storeSettings.emailConfig;
    setEmailConfig((prev) => ({
      ...prev,
      provider: ec.provider === "smtp" ? "smtp" : "resend",
      resendApiKey: "",
      resendApiKeyConfigured: Boolean(ec.resendApiKeyConfigured),
      smtpHost: ec.smtpHost || "",
      smtpPort: Number(ec.smtpPort) || 587,
      smtpSecure: Boolean(ec.smtpSecure),
      smtpUser: ec.smtpUser || "",
      smtpPassword: "",
      smtpPasswordConfigured: Boolean(ec.smtpPasswordConfigured),
      fromName: ec.fromName || "",
      fromAddress: ec.fromAddress || "",
    }));
  }, [storeSettings]);

  const emailPayload = {
    provider: emailConfig.provider,
    smtpHost: emailConfig.smtpHost,
    smtpPort: Number(emailConfig.smtpPort || 587),
    smtpSecure: emailConfig.smtpSecure,
    fromName: emailConfig.fromName,
    fromAddress: emailConfig.fromAddress,
    ...pickSecretFields("emailConfig", emailConfig),
  };

  return {
    emailConfig,
    setEmailConfig,
    testEmailAddress,
    setTestEmailAddress,
    isSendingTestEmail,
    setIsSendingTestEmail,
    emailPayload,
  };
}
