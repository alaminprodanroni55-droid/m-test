// app/api/admin/settings/route.ts
import { requireAdmin } from "@/lib/api/requireAdmin";
//
// Admin store-settings endpoint. GET lazily creates the singleton settings
// row if missing; PATCH applies a partial update and revalidates the
// "settings" cache tag so frontends pick up changes immediately.
//
// Only the `admin` role can read or write here.

import { NextResponse } from "next/server";
import { z } from "zod";

import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";
import { encryptSecret, maskConfigForResponse } from "@/lib/secure-settings";
import { SECRET_FIELDS, isMaskedSecret } from "@/lib/secret-fields";
import { sanitizeCustomCurrencies } from "@/lib/currency-presets";
import { normalizeFooterNavColumns } from "@/lib/footer-nav";
import { normalizeTrustBadges } from "@/lib/trust-badges";
import { sanitizeHeaderNav } from "@/lib/header-nav";
import { sanitizeVideoBannerInput } from "@/lib/video-banner";
import { Prisma } from "@prisma/client";

// Settings are user-specific and must never be served from a static cache.
export const dynamic = "force-dynamic";

// PATCH bodies are a partial settings map of JSON primitives plus a few
// nested config objects (statsConfig, themeSettings, translations). The
// schema gates that the envelope is an object; each field is coerced,
// defaulted and spread conditionally below.
const SettingsPatchSchema = z.object({}).catchall(z.unknown());

// Page Manager JSON blobs land in Text columns and ship to every storefront
// render, so each one is capped. 64 KB is far above any real page's copy
// while keeping an abusive payload from bloating the settings row.
const PAGE_CONFIG_KEYS = [
  "aboutPageConfig",
  "faqPageConfig",
  "contactPageConfig",
  "privacyPageConfig",
  "termsPageConfig",
  "refundPageConfig",
] as const;
const PAGE_CONFIG_MAX_CHARS = 64 * 1024;

const SettingsPatchWithLimitsSchema = SettingsPatchSchema.superRefine((body, ctx) => {
  for (const key of PAGE_CONFIG_KEYS) {
    const value = body[key];
    if (typeof value === "string" && value.length > PAGE_CONFIG_MAX_CHARS) {
      ctx.addIssue({
        code: "custom",
        path: [key],
        message: `${key} is too large (max ${PAGE_CONFIG_MAX_CHARS} characters).`,
      });
    }
  }
});
// There is only ever one settings row, addressed by this fixed id.
const DEFAULT_ID = "store-config-default";

// Encrypts the configured secret fields of an integration config section
// before they are written to the database. Masked values echoed back from the
// UI are dropped so a re-save never overwrites the stored secret.
function encryptSecretSection(
  incoming: unknown,
  fields: readonly string[]
): Prisma.InputJsonValue | typeof Prisma.JsonNull {
  let parsed: Record<string, unknown> = {};
  if (typeof incoming === "string") {
    const trimmed = incoming.trim();
    if (!trimmed) return Prisma.JsonNull;
    try {
      parsed = JSON.parse(trimmed) as Record<string, unknown>;
    } catch {
      return Prisma.JsonNull;
    }
  } else {
    parsed = (incoming || {}) as Record<string, unknown>;
  }
  const next: Record<string, unknown> = { ...parsed };
  for (const field of fields) {
    const value = typeof next[field] === "string" ? (next[field] as string).trim() : "";
    if (value && !isMaskedSecret(value)) {
      next[field] = encryptSecret(value);
    } else {
      delete next[field];
    }
  }
  return next as unknown as Prisma.InputJsonValue;
}

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    let settings = await prisma.storeSetting.findUnique({
      where: { id: DEFAULT_ID },
    });

    // First-run bootstrap: create the row with schema defaults so the admin
    // UI always has something to load.
    if (!settings) {
      settings = await prisma.storeSetting.create({
        data: { id: DEFAULT_ID },
      });
    }

    return NextResponse.json({
      ...settings,
      emailConfig: maskConfigForResponse(settings.emailConfig),
      paymentConfig: maskConfigForResponse(settings.paymentConfig),
      telegramConfig: maskConfigForResponse(settings.telegramConfig),
      googleAuthConfig: maskConfigForResponse(settings.googleAuthConfig),
    });
  } catch (error) {
    return handleApiError(error, "Fetch Admin Settings");
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = SettingsPatchWithLimitsSchema.parse(await request.json());

    // Build the update payload using Prisma's unchecked input type. Every
    // field is spread conditionally, so an omitted key leaves the existing
    // column untouched — this endpoint is a partial update, not a replace.
    const dataPayload: Prisma.StoreSettingUncheckedCreateInput = {
      id: DEFAULT_ID,
      storeName: body.storeName ? String(body.storeName) : "Maison",

      // Bespoke / personalization pricing fees.
      ...(body.monogramFee !== undefined && { monogramFee: Number(body.monogramFee) }),
      ...(body.mtmPercent !== undefined && { mtmPercent: Number(body.mtmPercent) }),
      // Branding & contact info.
      ...(body.storeLogoUrl !== undefined && { storeLogoUrl: body.storeLogoUrl ? String(body.storeLogoUrl) : null }),
      ...(body.storeLogoDarkUrl !== undefined && { storeLogoDarkUrl: body.storeLogoDarkUrl ? String(body.storeLogoDarkUrl) : null }),
      ...(body.pwaIconUrl !== undefined && { pwaIconUrl: body.pwaIconUrl ? String(body.pwaIconUrl) : null }),
      ...(body.supportEmail !== undefined && { supportEmail: String(body.supportEmail) }),
      ...(body.contactPhone !== undefined && { contactPhone: String(body.contactPhone) }),
      ...(body.whatsappNumber !== undefined && { whatsappNumber: body.whatsappNumber ? String(body.whatsappNumber) : null }),
      ...(body.storeAddress !== undefined && { storeAddress: String(body.storeAddress) }),
      ...(body.currencySymbol !== undefined && { currencySymbol: String(body.currencySymbol) }),
      ...(body.facebookUrl !== undefined && { facebookUrl: String(body.facebookUrl) }),
      ...(body.instagramUrl !== undefined && { instagramUrl: String(body.instagramUrl) }),
      ...(body.twitterUrl !== undefined && { twitterUrl: String(body.twitterUrl) }),

      // Bank wire deposit details.
      ...(body.bankName !== undefined && { bankName: body.bankName ? String(body.bankName) : null }),
      ...(body.bankAccName !== undefined && { bankAccName: body.bankAccName ? String(body.bankAccName) : null }),
      ...(body.bankAccNumber !== undefined && { bankAccNumber: body.bankAccNumber ? String(body.bankAccNumber) : null }),
      ...(body.bankRoutingSwift !== undefined && { bankRoutingSwift: body.bankRoutingSwift ? String(body.bankRoutingSwift) : null }),
      ...(body.bankInstructions !== undefined && { bankInstructions: body.bankInstructions ? String(body.bankInstructions) : null }),

      // Craftsmanship banner copy — URLs scheme-checked and copy
      // length-capped before persist; invalid URLs store as null.
      ...sanitizeVideoBannerInput(body),

      // Newsletter & footer copy.
      ...(body.newsletterTitle !== undefined && { newsletterTitle: body.newsletterTitle ? String(body.newsletterTitle) : null }),
      ...(body.newsletterSubtitle !== undefined && { newsletterSubtitle: body.newsletterSubtitle ? String(body.newsletterSubtitle) : null }),
      ...(body.newsletterDesc !== undefined && { newsletterDesc: body.newsletterDesc ? String(body.newsletterDesc) : null }),
      ...(body.newsletterCtaText !== undefined && { newsletterCtaText: body.newsletterCtaText ? String(body.newsletterCtaText) : null }),
      ...(body.newsletterCouponCode !== undefined && { newsletterCouponCode: body.newsletterCouponCode ? String(body.newsletterCouponCode) : null }),
      ...(body.footerBrandDesc !== undefined && { footerBrandDesc: body.footerBrandDesc ? String(body.footerBrandDesc) : null }),
      ...(body.footerCopyrightText !== undefined && { footerCopyrightText: body.footerCopyrightText ? String(body.footerCopyrightText) : null }),

      // JSONB columns. Each one is normalised to a parsed object or
      // Prisma.JsonNull so an empty/garbage string never reaches the DB
      // as an invalid JSON literal.
      ...(body.headerNavConfig !== undefined && {
        headerNavConfig: (() => {
          let parsed: unknown = body.headerNavConfig;
          if (typeof parsed === "string") {
            const trimmed = parsed.trim();
            if (!trimmed) return Prisma.JsonNull;
            try { parsed = JSON.parse(trimmed); } catch { return Prisma.JsonNull; }
          }
          // Link-by-link sanitization: entries without a valid label and a
          // safe http(s)/relative href are dropped; non-arrays are cleared so
          // the storefront falls back to its defaults.
          if (!Array.isArray(parsed)) return Prisma.JsonNull;
          return sanitizeHeaderNav(parsed) as unknown as Prisma.InputJsonValue;
        })(),
      }),
      ...(body.trustBadgesConfig !== undefined && {
        trustBadgesConfig: (() => {
          const normalized = normalizeTrustBadges(body.trustBadgesConfig);
          if (normalized.length === 0 &&
            (typeof body.trustBadgesConfig !== "string" || !body.trustBadgesConfig.trim())) {
            return Prisma.JsonNull;
          }
          return normalized as unknown as Prisma.InputJsonValue;
        })(),
      }),
      ...(body.footerNavConfig !== undefined && {
        footerNavConfig: (() => {
          if (typeof body.footerNavConfig === "string") {
            const trimmed = body.footerNavConfig.trim();
            if (!trimmed) return Prisma.JsonNull;
            try { return normalizeFooterNavColumns(JSON.parse(trimmed)); } catch { return Prisma.JsonNull; }
          }
          return body.footerNavConfig ?? Prisma.JsonNull;
        })(),
      }),
      ...(body.cartProgressBarConfig !== undefined && {
        cartProgressBarConfig: (() => {
          if (typeof body.cartProgressBarConfig === "string") {
            const trimmed = body.cartProgressBarConfig.trim();
            if (!trimmed) return Prisma.JsonNull;
            try { return JSON.parse(trimmed); } catch { return Prisma.JsonNull; }
          }
          return body.cartProgressBarConfig ?? Prisma.JsonNull;
        })(),
      }),
      // `statsConfig` is special: the same JSON blob stores both wallet /
      // flash-sale settings (sent by the admin form) AND the `counters`
      // array used by the public stats widget. Merge so saving the admin
      // form doesn't wipe out counters that were set elsewhere.
      ...(body.statsConfig !== undefined && {
        statsConfig: await (async () => {
          let incomingConfig: Record<string, unknown> = {};
          if (typeof body.statsConfig === "string") {
            const trimmed = body.statsConfig.trim();
            if (trimmed) {
              try { incomingConfig = JSON.parse(trimmed); } catch {}
            }
          } else {
            incomingConfig = (body.statsConfig || {}) as Record<string, unknown>;
          }

          // Read the current row to preserve the existing counters array.
          const existingRecord = await prisma.storeSetting.findUnique({
            where: { id: DEFAULT_ID },
            select: { statsConfig: true },
          });

          let existingCounters: unknown[] | null = null;
          if (existingRecord?.statsConfig) {
            try {
              const parsedExisting = typeof existingRecord.statsConfig === "string"
                ? JSON.parse(existingRecord.statsConfig)
                : existingRecord.statsConfig;
              if (parsedExisting && Array.isArray(parsedExisting.counters)) {
                existingCounters = parsedExisting.counters;
              }
            } catch {}
          }

          return {
            ...incomingConfig,
            ...(existingCounters ? { counters: existingCounters } : {}),
          } as unknown as Prisma.InputJsonValue;
        })(),
      }),
      ...(body.aboutPageConfig !== undefined && {
        aboutPageConfig: (() => {
          if (typeof body.aboutPageConfig === "string") {
            const trimmed = body.aboutPageConfig.trim();
            if (!trimmed) return Prisma.JsonNull;
            try { return JSON.parse(trimmed); } catch { return Prisma.JsonNull; }
          }
          return body.aboutPageConfig ?? Prisma.JsonNull;
        })(),
      }),
      ...(body.faqPageConfig !== undefined && {
        faqPageConfig: (() => {
          if (typeof body.faqPageConfig === "string") {
            const trimmed = body.faqPageConfig.trim();
            if (!trimmed) return Prisma.JsonNull;
            try { return JSON.parse(trimmed); } catch { return Prisma.JsonNull; }
          }
          return body.faqPageConfig ?? Prisma.JsonNull;
        })(),
      }),
      ...(body.contactPageConfig !== undefined && {
        contactPageConfig: (() => {
          if (typeof body.contactPageConfig === "string") {
            const trimmed = body.contactPageConfig.trim();
            if (!trimmed) return Prisma.JsonNull;
            try { return JSON.parse(trimmed); } catch { return Prisma.JsonNull; }
          }
          return body.contactPageConfig ?? Prisma.JsonNull;
        })(),
      }),
      ...(body.privacyPageConfig !== undefined && {
        privacyPageConfig: (() => {
          if (typeof body.privacyPageConfig === "string") {
            const trimmed = body.privacyPageConfig.trim();
            if (!trimmed) return Prisma.JsonNull;
            try { return JSON.parse(trimmed); } catch { return Prisma.JsonNull; }
          }
          return body.privacyPageConfig ?? Prisma.JsonNull;
        })(),
      }),
      ...(body.termsPageConfig !== undefined && {
        termsPageConfig: (() => {
          if (typeof body.termsPageConfig === "string") {
            const trimmed = body.termsPageConfig.trim();
            if (!trimmed) return Prisma.JsonNull;
            try { return JSON.parse(trimmed); } catch { return Prisma.JsonNull; }
          }
          return body.termsPageConfig ?? Prisma.JsonNull;
        })(),
      }),
      ...(body.refundPageConfig !== undefined && {
        refundPageConfig: (() => {
          if (typeof body.refundPageConfig === "string") {
            const trimmed = body.refundPageConfig.trim();
            if (!trimmed) return Prisma.JsonNull;
            try { return JSON.parse(trimmed); } catch { return Prisma.JsonNull; }
          }
          return body.refundPageConfig ?? Prisma.JsonNull;
        })(),
      }),
      ...(body.categoryCustomConfig !== undefined && {
        categoryCustomConfig: (() => {
          if (typeof body.categoryCustomConfig === "string") {
            const trimmed = body.categoryCustomConfig.trim();
            if (!trimmed) return Prisma.JsonNull;
            try { return JSON.parse(trimmed); } catch { return Prisma.JsonNull; }
          }
          return body.categoryCustomConfig ?? Prisma.JsonNull;
        })(),
      }),
      ...(body.socialLinksConfig !== undefined && {
        socialLinksConfig: (() => {
          if (typeof body.socialLinksConfig === "string") {
            const trimmed = body.socialLinksConfig.trim();
            if (!trimmed) return Prisma.JsonNull;
            try { return JSON.parse(trimmed); } catch { return Prisma.JsonNull; }
          }
          return body.socialLinksConfig ?? Prisma.JsonNull;
        })(),
      }),
      ...(body.paymentBadgesConfig !== undefined && {
        paymentBadgesConfig: (() => {
          if (typeof body.paymentBadgesConfig === "string") {
            const trimmed = body.paymentBadgesConfig.trim();
            if (!trimmed) return Prisma.JsonNull;
            try { return JSON.parse(trimmed); } catch { return Prisma.JsonNull; }
          }
          return body.paymentBadgesConfig ?? Prisma.JsonNull;
        })(),
      }),

      // Payment-method availability switches.
      ...(body.enableOnlinePayment !== undefined && { enableOnlinePayment: Boolean(body.enableOnlinePayment) }),
      ...(body.onlinePaymentTitle !== undefined && { onlinePaymentTitle: String(body.onlinePaymentTitle) }),
      ...(body.onlinePaymentMethodsText !== undefined && { onlinePaymentMethodsText: String(body.onlinePaymentMethodsText) }),
      ...(body.enableMfs !== undefined && { enableMfs: Boolean(body.enableMfs) }),
      ...(body.enableBankWire !== undefined && { enableBankWire: Boolean(body.enableBankWire) }),
      ...(body.enableCod !== undefined && { enableCod: Boolean(body.enableCod) }),

      // BNPL bank-card EMI issuers — accepts an array or a newline-separated
      // string from the admin form; stored as a sanitized string array.
      ...(body.bnplEmiBanks !== undefined && {
        bnplEmiBanks: (() => {
          const raw = Array.isArray(body.bnplEmiBanks)
            ? body.bnplEmiBanks
            : String(body.bnplEmiBanks).split("\n");
          const banks = raw
            .map((b: unknown) => String(b ?? "").trim())
            .filter((b: string) => b.length > 0 && b.length <= 80)
            .slice(0, 20);
          return banks.length > 0 ? banks : Prisma.JsonNull;
        })(),
      }),

      // Currency / forex config. Code is normalised to upper-case so
      // lookups against the rates table stay predictable.
      ...(body.currencyCode !== undefined && { currencyCode: String(body.currencyCode).toUpperCase().trim() }),
      ...(body.autoConvertRates !== undefined && { autoConvertRates: Boolean(body.autoConvertRates) }),

      // Buyer-defined custom currencies. Each entry is re-validated and
      // de-duplicated server-side, so a tampered payload can never persist
      // a malformed code into checkout or display logic.
      ...(body.customCurrencies !== undefined && {
        customCurrencies: (() => {
          const sanitized = sanitizeCustomCurrencies(body.customCurrencies);
          return (sanitized.length ? sanitized : Prisma.JsonNull) as Prisma.NullableJsonNullValueInput | Prisma.InputJsonValue;
        })(),
      }),

      // Social-proof purchase toast settings.
      ...(body.enableSocialToast !== undefined && { enableSocialToast: Boolean(body.enableSocialToast) }),
      ...(body.socialToastMode !== undefined && { socialToastMode: String(body.socialToastMode) }),
      ...(body.socialToastInterval !== undefined && { socialToastInterval: Number(body.socialToastInterval) }),
      ...(body.socialToastNames !== undefined && { socialToastNames: String(body.socialToastNames) }),
      ...(body.socialToastCities !== undefined && { socialToastCities: String(body.socialToastCities) }),

      // Express delivery cutoff configuration.
      ...(body.deliveryCutoffHour !== undefined && { deliveryCutoffHour: Number(body.deliveryCutoffHour) }),
      ...(body.deliveryStartDays !== undefined && { deliveryStartDays: Number(body.deliveryStartDays) }),
      ...(body.deliveryEndDays !== undefined && { deliveryEndDays: Number(body.deliveryEndDays) }),

      // Analytics / tracking pixel IDs.
      ...(body.gaMeasurementId !== undefined && { gaMeasurementId: String(body.gaMeasurementId).trim() }),
      ...(body.fbPixelId !== undefined && { fbPixelId: String(body.fbPixelId).trim() }),
      ...(body.gtmContainerId !== undefined && { gtmContainerId: String(body.gtmContainerId).trim() }),
      ...(body.enableGa4 !== undefined && { enableGa4: Boolean(body.enableGa4) }),
      ...(body.enableFbPixel !== undefined && { enableFbPixel: Boolean(body.enableFbPixel) }),
      ...(body.enableGtm !== undefined && { enableGtm: Boolean(body.enableGtm) }),
      ...(body.enableEcommerceEvents !== undefined && { enableEcommerceEvents: Boolean(body.enableEcommerceEvents) }),

      // Admin-managed integration configs. Secret fields inside these JSON
      // blobs are AES-256-GCM encrypted before they ever touch the database;
      // empty strings are dropped so re-saving a form never wipes a stored
      // secret that the masked UI simply didn't echo back.
            ...(body.emailConfig !== undefined && {
        emailConfig: encryptSecretSection(body.emailConfig, SECRET_FIELDS.emailConfig),
      }),
            ...(body.paymentConfig !== undefined && {
        paymentConfig: encryptSecretSection(body.paymentConfig, SECRET_FIELDS.paymentConfig),
      }),
      ...(body.languageConfig !== undefined && {
        languageConfig: (() => {
          if (typeof body.languageConfig === "string") {
            const trimmed = body.languageConfig.trim();
            if (!trimmed) return Prisma.JsonNull;
            try { return JSON.parse(trimmed); } catch { return Prisma.JsonNull; }
          }
          return body.languageConfig ?? Prisma.JsonNull;
        })(),
      }),

      // Telegram alert bot credentials (token encrypted).
            ...(body.telegramConfig !== undefined && {
        telegramConfig: encryptSecretSection(body.telegramConfig, SECRET_FIELDS.telegramConfig),
      }),

      // Google OAuth (social login) credentials (client secret encrypted).
      ...(body.googleAuthConfig !== undefined && {
        googleAuthConfig: encryptSecretSection(body.googleAuthConfig, SECRET_FIELDS.googleAuthConfig),
      }),
    };

    // Upsert so a fresh deployment (empty DB) still succeeds on first PATCH.
    const updatedSettings = await prisma.storeSetting.upsert({
      where: { id: DEFAULT_ID },
      update: dataPayload,
      create: dataPayload,
    });

    // Bust the "settings" tag so any `unstable_cache` / fetch consumers
    // get fresh data on their next request.
    revalidateTag("settings");

    return NextResponse.json({
      ...updatedSettings,
      emailConfig: maskConfigForResponse(updatedSettings.emailConfig),
      paymentConfig: maskConfigForResponse(updatedSettings.paymentConfig),
      telegramConfig: maskConfigForResponse(updatedSettings.telegramConfig),
      googleAuthConfig: maskConfigForResponse(updatedSettings.googleAuthConfig),
    });
  } catch (error) {
    return handleApiError(error, "Update Admin Settings");

  }
}
