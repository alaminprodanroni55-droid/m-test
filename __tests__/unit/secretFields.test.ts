// __tests__/unit/secretFields.test.ts
// Verifies the shared secret-field table used by the admin settings UI and the
// settings API route: masked or empty values are never picked into save
// payloads, so re-saving a form cannot wipe stored secrets.

import { SECRET_FIELDS, isMaskedSecret, pickSecretFields } from "@/lib/secret-fields";

describe("SECRET_FIELDS", () => {
  it("declares every integration secret in one table", () => {
    expect(SECRET_FIELDS.emailConfig).toEqual(["resendApiKey", "smtpPassword"]);
    expect(SECRET_FIELDS.paymentConfig).toEqual(["stripeSecretKey", "stripeWebhookSecret"]);
    expect(SECRET_FIELDS.telegramConfig).toEqual(["botToken"]);
    expect(SECRET_FIELDS.googleAuthConfig).toEqual(["googleClientSecret"]);
  });
});

describe("isMaskedSecret", () => {
  it("detects the masked placeholder echoed by the UI", () => {
    expect(isMaskedSecret("\u2022\u2022\u2022\u2022abcd")).toBe(true);
  });

  it("accepts fresh values and non-strings", () => {
    expect(isMaskedSecret("re_test_key")).toBe(false);
    expect(isMaskedSecret(undefined)).toBe(false);
    expect(isMaskedSecret(42)).toBe(false);
  });
});

describe("pickSecretFields", () => {
  it("keeps only fresh, non-empty secret values", () => {
    const picked = pickSecretFields("emailConfig", {
      resendApiKey: "re_fresh_key",
      smtpPassword: "",
    });

    expect(picked).toEqual({ resendApiKey: "re_fresh_key" });
  });

  it("drops masked values so stored secrets survive a re-save", () => {
    const picked = pickSecretFields("paymentConfig", {
      stripeSecretKey: "\u2022\u2022\u2022\u2022abcd",
      stripeWebhookSecret: "test-webhook-secret-value",
    });

    expect(picked).toEqual({ stripeWebhookSecret: "test-webhook-secret-value" });
  });

  it("returns an empty object for missing sections", () => {
    expect(pickSecretFields("telegramConfig", undefined)).toEqual({});
  });
});
