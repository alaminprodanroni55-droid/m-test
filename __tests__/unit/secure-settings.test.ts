// __tests__/unit/secure-settings.test.ts
// Verifies the admin-managed credential vault: AES-256-GCM round-trip,
// tamper rejection, masking and the DB-over-env config resolvers.

process.env.SETTINGS_ENCRYPTION_KEY = "unit-test-encryption-key";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    storeSetting: {
      findUnique: jest.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";
import {
  encryptSecret,
  decryptSecret,
  maskSecret,
  getEmailDeliveryConfig,
  getPaymentGatewayConfig,
  maskConfigForResponse,
} from "@/lib/secure-settings";

const mockedFindUnique = prisma.storeSetting.findUnique as jest.Mock;

describe("secret encryption", () => {
  it("round-trips a plain secret", () => {
    const cipher = encryptSecret("sk_test_abc123");
    expect(cipher).not.toContain("sk_test_abc123");
    expect(cipher.startsWith("enc:v1:")).toBe(true);
    expect(decryptSecret(cipher)).toBe("sk_test_abc123");
  });

  it("produces unique ciphertexts for the same plaintext", () => {
    expect(encryptSecret("same-secret")).not.toBe(encryptSecret("same-secret"));
  });

  it("rejects tampered ciphertext instead of returning garbage", () => {
    const cipher = encryptSecret("secret-value");
    const parts = cipher.split(":");
    parts[3] = Buffer.from("tampered").toString("base64");
    expect(decryptSecret(parts.join(":"))).toBe("");
  });

  it("leaves plaintext values untouched on decrypt for backwards compatibility", () => {
    expect(decryptSecret("raw-env-value")).toBe("raw-env-value");
    expect(decryptSecret("")).toBe("");
    expect(decryptSecret(null)).toBe("");
  });

  it("is idempotent for already-encrypted values", () => {
    const once = encryptSecret("value");
    expect(encryptSecret(once)).toBe(once);
  });
});

describe("maskSecret", () => {
  it("reveals only the last four characters", () => {
    expect(maskSecret(encryptSecret("sk_test_4242"))).toBe("••••4242");
  });

  it("returns an empty string for empty values", () => {
    expect(maskSecret("")).toBe("");
    expect(maskSecret(null)).toBe("");
  });
});

describe("maskConfigForResponse", () => {
  it("masks secret fields and adds configured flags", () => {
    const masked = maskConfigForResponse({
      provider: "resend",
      resendApiKey: encryptSecret("test-key-not-real"),
      smtpHost: "smtp.example.com",
    });
    expect(masked).not.toBeNull();
    expect(masked!.resendApiKey).toBe("••••real");
    expect(masked!.resendApiKeyConfigured).toBe(true);
    expect(masked!.smtpHost).toBe("smtp.example.com");
  });

  it("parses JSON string configs", () => {
    const masked = maskConfigForResponse(JSON.stringify({ stripeSecretKey: encryptSecret("sk_test_fixture") }));
    expect(masked!.stripeSecretKey).toBe("••••ture");
    expect(masked!.stripeSecretKeyConfigured).toBe(true);
  });

  it("returns null for empty input", () => {
    expect(maskConfigForResponse(null)).toBeNull();
    expect(maskConfigForResponse("")).toBeNull();
  });
});

describe("getEmailDeliveryConfig", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.RESEND_API_KEY;
    delete process.env.SMTP_HOST;
  });

  it("returns none when nothing is configured", async () => {
    mockedFindUnique.mockResolvedValue(null);
    const config = await getEmailDeliveryConfig();
    expect(config.provider).toBe("none");
  });

  it("prefers database values over environment variables", async () => {
    process.env.RESEND_API_KEY = "test-key-not-real-env";
    mockedFindUnique.mockResolvedValue({
      emailConfig: JSON.stringify({
        provider: "smtp",
        smtpHost: "smtp.db-host.com",
        smtpPort: 465,
        smtpSecure: true,
        resendApiKey: encryptSecret("test-key-not-real-db"),
      }),
    });

    const config = await getEmailDeliveryConfig();
    expect(config.provider).toBe("smtp");
    expect(config.smtpHost).toBe("smtp.db-host.com");
    expect(config.smtpPort).toBe(465);
    expect(config.smtpSecure).toBe(true);
    expect(config.resendApiKey).toBe("test-key-not-real-db");
  });

  it("falls back to environment variables when the database is empty", async () => {
    process.env.RESEND_API_KEY = "test-key-not-real-env";
    mockedFindUnique.mockResolvedValue(null);

    const config = await getEmailDeliveryConfig();
    expect(config.provider).toBe("resend");
    expect(config.resendApiKey).toBe("test-key-not-real-env");
  });
});

describe("getPaymentGatewayConfig", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.STRIPE_SECRET_KEY;
  });

  it("reports the stripe mode from the resolved key", async () => {
    mockedFindUnique.mockResolvedValue({
      paymentConfig: JSON.stringify({ stripeSecretKey: encryptSecret("sk_test_fixture99") }),
    });

    const config = await getPaymentGatewayConfig();
    expect(config.stripeConfigured).toBe(true);
    expect(config.stripeMode).toBe("test");
    expect(config.stripeSecretKey).toBe("sk_test_fixture99");
  });

  it("falls back to the environment key and marks it as test mode", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_envkey";
    mockedFindUnique.mockResolvedValue(null);

    const config = await getPaymentGatewayConfig();
    expect(config.stripeMode).toBe("test");
    expect(config.stripeSecretKey).toBe("sk_test_envkey");
  });
});

describe("getGoogleAuthConfig", () => {
  const freshModule = async () => {
    jest.resetModules();
    const mod = await import("@/lib/secure-settings");
    const prismaModule = await import("@/lib/prisma");
    const findUnique = (prismaModule as typeof import("@/lib/prisma")).prisma.storeSetting.findUnique as jest.Mock;
    return { getGoogleAuthConfig: mod.getGoogleAuthConfig, findUnique };
  };

  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
  });

  it("prefers database values over environment variables", async () => {
    process.env.GOOGLE_CLIENT_ID = "env-client-id.apps.googleusercontent.com";
    const { getGoogleAuthConfig, findUnique } = await freshModule();
    findUnique.mockResolvedValue({
      googleAuthConfig: JSON.stringify({
        clientId: "db-client-id.apps.googleusercontent.com",
        googleClientSecret: encryptSecret("gocsp_fixture_secret"),
      }),
    });

    const config = await getGoogleAuthConfig();
    expect(config.configured).toBe(true);
    expect(config.source).toBe("database");
    expect(config.clientId).toBe("db-client-id.apps.googleusercontent.com");
    expect(config.clientSecret).toBe("gocsp_fixture_secret");
  });

  it("falls back to environment variables when the database is empty", async () => {
    process.env.GOOGLE_CLIENT_ID = "env-client-id.apps.googleusercontent.com";
    process.env.GOOGLE_CLIENT_SECRET = "gocsp_env_secret";
    const { getGoogleAuthConfig, findUnique } = await freshModule();
    findUnique.mockResolvedValue(null);

    const config = await getGoogleAuthConfig();
    expect(config.configured).toBe(true);
    expect(config.source).toBe("environment");
    expect(config.clientId).toBe("env-client-id.apps.googleusercontent.com");
    expect(config.clientSecret).toBe("gocsp_env_secret");
  });

  it("reports none when nothing is configured", async () => {
    const { getGoogleAuthConfig, findUnique } = await freshModule();
    findUnique.mockResolvedValue(null);

    const config = await getGoogleAuthConfig();
    expect(config.configured).toBe(false);
    expect(config.source).toBe("none");
    expect(config.clientId).toBe("");
    expect(config.clientSecret).toBe("");
  });

  it("masks the client secret in API responses", () => {
    const masked = maskConfigForResponse({
      clientId: "db-client-id.apps.googleusercontent.com",
      googleClientSecret: encryptSecret("gocsp_fixture_secret"),
    });
    expect(masked).not.toBeNull();
    expect(masked!.clientId).toBe("db-client-id.apps.googleusercontent.com");
    expect(masked!.googleClientSecret).toBe("••••cret");
    expect(masked!.googleClientSecretConfigured).toBe(true);
  });
});
