// app/api/admin/ui-strings/route.ts
//
// Admin endpoint for the "UI Strings" tab: every static label rendered from
// the bundled locale dictionaries (locales/*.json) can be overridden per
// language without code changes. Overrides live in the single StoreSetting
// row's `uiStringOverrides` JSON column as { [language]: { [dottedKey]: value } }.
//
// Only the `admin` role can read or write here. English is the source of
// dictionary defaults stay reachable by clearing a field, including English.

import { requireAdmin } from "@/lib/api/requireAdmin";

import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { handleApiError } from "@/lib/error-handler";
import en from "@/locales/en.json";
import {
  flattenDictionary,
  mergeUiStringOverrides,
  parseUiStringOverrides,
} from "@/lib/ui-strings";
import { sanitizeCustomLanguages } from "@/lib/custom-languages";

export const dynamic = "force-dynamic";

// There is exactly one store settings row, addressed by this fixed id.
const STORE_SETTINGS_ID = "store-config-default";

// A concurrent admin saved between this request's read and write; the
// transaction retried its cap.
const SERIALIZATION_FAILURE = "P2034";

// Prisma request errors carry a P#### code property. Matched structurally
// rather than with instanceof so the mapping holds regardless of how the
// client runtime is bundled or loaded.
const prismaErrorCode = (error: unknown): string | undefined =>
  error instanceof Error ? (error as { code?: string }).code : undefined;

const prismaErrorName = (error: unknown): string | undefined =>
  error instanceof Error ? (error as { name?: string }).name : undefined;

const MAX_SAVE_ATTEMPTS = 3;

const UiStringsSchema = z.object({
  language: z.string().min(2).max(5),
  entries: z.record(z.string().max(200), z.string().max(1000).nullable()),
});

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const row = await prisma.storeSetting.findUnique({
      where: { id: STORE_SETTINGS_ID },
      select: { uiStringOverrides: true },
    });
    return NextResponse.json({
      strings: flattenDictionary(en),
      overrides: parseUiStringOverrides(row?.uiStringOverrides),
    });
  } catch (error) {
    return handleApiError(error, "GET /api/admin/ui-strings");
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const parsed = UiStringsSchema.parse(await request.json());
    const { language, entries } = parsed;

    // Accept any language the storefront actually offers: the three bundled
    // locales plus every admin-registered custom language. Overrides resolve
    // ahead of the bundled dictionary on both server and client, so admins
    // can reword the theme's English text too. Clearing a field restores the
    // bundled default.
    //
    // Read, merge, and write run in one serializable transaction with a
    // bounded retry so two admins saving different languages concurrently
    // can never drop each other's overrides via a lost read-modify-write.
    let updated: { uiStringOverrides: unknown } | null = null;
    let unknownLanguage = false;

    for (let attempt = 0; attempt < MAX_SAVE_ATTEMPTS; attempt++) {
      try {
        updated = await prisma.$transaction(
          async (tx) => {
            const row = await tx.storeSetting.findUnique({
              where: { id: STORE_SETTINGS_ID },
              select: { uiStringOverrides: true, languageConfig: true },
            });
            if (!row) return null;

            const customCodes = sanitizeCustomLanguages(
              (row.languageConfig as { customLanguages?: unknown } | null)?.customLanguages
            ).map((c) => c.code);
            if (!["en", "bn", "ar", ...customCodes].includes(language)) {
              unknownLanguage = true;
              return null;
            }

            const merged = mergeUiStringOverrides(
              row.uiStringOverrides,
              language,
              entries
            );

            return tx.storeSetting.update({
              where: { id: STORE_SETTINGS_ID },
              data: { uiStringOverrides: merged },
              select: { uiStringOverrides: true },
            });
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
        );
        break;
      } catch (txError) {
        const isSerializationFailure = prismaErrorCode(txError) === SERIALIZATION_FAILURE;
        if (isSerializationFailure && attempt < MAX_SAVE_ATTEMPTS - 1) continue;
        throw txError;
      }
    }

    if (unknownLanguage) {
      return NextResponse.json({ error: "Unknown language." }, { status: 400 });
    }
    if (!updated) {
      return NextResponse.json({ error: "Store settings not found." }, { status: 404 });
    }

    try {
      revalidateTag("settings");
      revalidateTag("products");
    } catch {}

    return NextResponse.json({
      ok: true,
      overrides: parseUiStringOverrides(updated.uiStringOverrides),
    });
  } catch (dbError) {
    if (prismaErrorCode(dbError) === SERIALIZATION_FAILURE) {
      return NextResponse.json(
        { error: "Too many concurrent updates. Please try again." },
        { status: 503 }
      );
    }
    if (
      prismaErrorCode(dbError)?.startsWith("P") ||
      prismaErrorName(dbError) === "PrismaClientInitializationError"
    ) {
      return NextResponse.json(
        { error: "Database unavailable. UI strings were not saved." },
        { status: 503 }
      );
    }
    return handleApiError(dbError, "PATCH /api/admin/ui-strings");
  }
}
