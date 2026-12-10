// lib/secure-settings.ts
//
// Admin-managed integration credentials live inside StoreSetting JSON blobs
// (emailConfig, paymentConfig). Secret values are stored AES-256-GCM
// encrypted so a database dump never exposes API keys. This module provides
// the encryption primitives plus resolvers that merge the database values
// over the legacy environment variables, so a buyer can configure everything
// from the admin panel while existing deployments keep working unchanged.

import { createCipheriv, createDecipheriv, scryptSync, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

const DEFAULT_SETTINGS_ID = "store-config-default";
const SECRET_PREFIX = "enc:v1:";

function getKey(): Buffer {
  const source =
    process.env.SETTINGS_ENCRYPTION_KEY?.trim() ||
    process.env.NEXTAUTH_SECRET?.trim() ||
    "maison-insecure-development-key";
  return scryptSync(source, "maison.settings.v1", 32);
}

export function encryptSecret(plain: string): string {
  if (!plain) return "";
  if (plain.startsWith(SECRET_PREFIX)) return plain;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${SECRET_PREFIX}${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptSecret(value: string | undefined | null): string {
  if (!value) return "";
  if (!value.startsWith(SECRET_PREFIX)) return value;
  try {
    const [ivB64, tagB64, dataB64] = value.slice(SECRET_PREFIX.length).split(":");
    const decipher = createDecipheriv("aes-256-gcm", getKey(), Buffer.from(ivB64, "base64"));
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(dataB64, "base64")), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}

export function maskSecret(value: string | undefined | null): string {
  const plain = value ? decryptSecret(value) : "";
  if (!plain) return "";
  return `••••${plain.slice(-4)}`;
}

type JsonRecord = Record<string, unknown>;

async function readConfigColumn(
  column: "emailConfig" | "paymentConfig" | "telegramConfig" | "googleAuthConfig"
): Promise<JsonRecord> {
  try {
    const row = await prisma.storeSetting.findUnique({
      where: { id: DEFAULT_SETTINGS_ID },
      select: { [column]: true },
    });
    const raw = row ? (row as Record<string, unknown>)[column] : undefined;
    if (!raw) return {};
    if (typeof raw === "string") {
      const trimmed = raw.trim();
      return trimmed ? (JSON.parse(trimmed) as JsonRecord) : {};
    }
    return raw as JsonRecord;
  } catch {
    return {};
  }
}

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export interface EmailDeliveryConfig {
  provider: "resend" | "smtp" | "none";
  resendApiKey: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPassword: string;
  fromName: string;
  fromAddress: string;
}

export async function getEmailDeliveryConfig(): Promise<EmailDeliveryConfig> {
  const stored = await readConfigColumn("emailConfig");
  const provider = str(stored.provider) === "smtp" ? "smtp" : str(stored.provider) === "resend" ? "resend" : "none";

  const resendApiKey = decryptSecret(str(stored.resendApiKey)) || process.env.RESEND_API_KEY?.trim() || "";
  const smtpHost = str(stored.smtpHost) || process.env.SMTP_HOST?.trim() || "";
  const rawPort = typeof stored.smtpPort === "number" ? String(stored.smtpPort) : str(stored.smtpPort);
  const smtpPort = Number(rawPort || process.env.SMTP_PORT || 587) || 587;
  const smtpSecure = stored.smtpSecure !== undefined ? Boolean(stored.smtpSecure) : smtpPort === 465;
  const smtpUser = str(stored.smtpUser) || process.env.SMTP_USER?.trim() || "";
  const smtpPassword = decryptSecret(str(stored.smtpPassword)) || process.env.SMTP_PASSWORD?.trim() || "";
  const fromName = str(stored.fromName) || process.env.EMAIL_FROM_NAME?.trim() || "Maison";
  const fromAddress = str(stored.fromAddress) || process.env.EMAIL_FROM?.trim() || "";

  let resolvedProvider: EmailDeliveryConfig["provider"] = provider;
  if (provider === "none") {
    resolvedProvider = resendApiKey || smtpHost ? (smtpHost && !resendApiKey ? "smtp" : resendApiKey ? "resend" : "none") : "none";
  } else if (provider === "resend" && !resendApiKey && smtpHost) {
    resolvedProvider = "smtp";
  }

  return { provider: resolvedProvider, resendApiKey, smtpHost, smtpPort, smtpSecure, smtpUser, smtpPassword, fromName, fromAddress };
}

export interface TelegramConfig {
  botToken: string;
  chatId: string;
  configured: boolean;
}

export async function getTelegramConfig(): Promise<TelegramConfig> {
  const stored = await readConfigColumn("telegramConfig");
  const botToken = decryptSecret(str(stored.botToken)) || process.env.TELEGRAM_BOT_TOKEN?.trim() || "";
  const chatId = str(stored.chatId) || process.env.TELEGRAM_CHAT_ID?.trim() || "";
  return { botToken, chatId, configured: Boolean(botToken && chatId) };
}

export interface PaymentGatewayConfig {
  stripePublishableKey: string;
  stripeSecretKey: string;
  stripeWebhookSecret: string;
  stripeConfigured: boolean;
  stripeMode: "test" | "live" | "none";
}

export async function getPaymentGatewayConfig(): Promise<PaymentGatewayConfig> {
  const stored = await readConfigColumn("paymentConfig");

  const stripePublishableKey =
    str(stored.stripePublishableKey) || process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() || "";
  const stripeSecretKey =
    decryptSecret(str(stored.stripeSecretKey)) || process.env.STRIPE_SECRET_KEY?.trim() || "";
  const stripeWebhookSecret =
    decryptSecret(str(stored.stripeWebhookSecret)) || process.env.STRIPE_WEBHOOK_SECRET?.trim() || "";

  return {
    stripePublishableKey,
    stripeSecretKey,
    stripeWebhookSecret,
    stripeConfigured: Boolean(stripeSecretKey),
    stripeMode: stripeSecretKey.startsWith("sk_live_") ? "live" : stripeSecretKey.startsWith("sk_test_") ? "test" : "none",
  };
}

// Prepares a JSON blob for API responses: secret fields are replaced with
// masked previews so no recoverable credential ever leaves the server.
export function maskConfigForResponse(config: unknown): JsonRecord | null {
  if (!config) return null;
  let parsed: JsonRecord;
  if (typeof config === "string") {
    const trimmed = config.trim();
    if (!trimmed) return null;
    try {
      parsed = JSON.parse(trimmed) as JsonRecord;
    } catch {
      return null;
    }
  } else {
    parsed = config as JsonRecord;
  }

  const masked: JsonRecord = { ...parsed };
  for (const key of ["resendApiKey", "smtpPassword", "stripeSecretKey", "stripeWebhookSecret", "telegramBotToken", "googleClientSecret"]) {
    if (key in masked) {
      masked[`${key}Configured`] = Boolean(str(masked[key]));
      masked[key] = maskSecret(str(masked[key]));
    }
  }
  return masked;
}

export interface GoogleAuthConfig {
  clientId: string;
  clientSecret: string;
  configured: boolean;
  source: "database" | "environment" | "none";
}

// Short-TTL cache so the NextAuth route handler (which resolves the Google
// provider on every auth request) does not hit the database each time, while
// admin panel changes still propagate within seconds.
const GOOGLE_CONFIG_CACHE_TTL_MS = 30_000;
let googleConfigCache: { data: GoogleAuthConfig; expiresAt: number } | null = null;

// Resolves the Google OAuth credentials: the admin panel database values take
// precedence, with the legacy environment variables (GOOGLE_CLIENT_ID /
// GOOGLE_CLIENT_SECRET) as fallback so existing deployments keep working.
export async function getGoogleAuthConfig(): Promise<GoogleAuthConfig> {
  if (googleConfigCache && googleConfigCache.expiresAt > Date.now()) {
    return googleConfigCache.data;
  }

  const stored = await readConfigColumn("googleAuthConfig");
  const envClientId = process.env.GOOGLE_CLIENT_ID?.trim() || "";
  const envClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || "";

  const dbClientId = str(stored.clientId);
  const dbClientSecret = decryptSecret(str(stored.googleClientSecret));

  const clientId = dbClientId || envClientId;
  const clientSecret = dbClientSecret || envClientSecret;
  const source: GoogleAuthConfig["source"] = dbClientId || dbClientSecret
    ? "database"
    : envClientId || envClientSecret
      ? "environment"
      : "none";

  const data: GoogleAuthConfig = { clientId, clientSecret, configured: Boolean(clientId && clientSecret), source };
  googleConfigCache = { data, expiresAt: Date.now() + GOOGLE_CONFIG_CACHE_TTL_MS };
  return data;
}
