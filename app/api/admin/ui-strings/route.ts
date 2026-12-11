// app/api/admin/ui-strings/route.ts
//
// Admin endpoint for the "UI Strings" tab: every static label rendered from
// the bundled locale dictionaries (locales/*.json) can be overridden per
// language without code changes. Overrides live in the single StoreSetting
// row's `uiStringOverrides` JSON column as { [language]: { [dottedKey]: value } }.
//
// Only the `admin` role can read or write here. English is the source of
// truth for the dictionary itself, so overrides for "en" are rejected.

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

    if (language === "en") {
      return NextResponse.json(
        { error: "English is the source dictionary — only bn, ar, and custom languages can be overridden." },
        { status: 400 }
      );
    }

    // Accept any language the storefront actually offers: the three bundled
    // locales plus every admin-registered custom language.
    const row = await prisma.storeSetting.findUnique({
      where: { id: STORE_SETTINGS_ID },
      select: { uiStringOverrides: true, languageConfig: true },
    });
    if (!row) {
      return NextResponse.json({ error: "Store settings not found." }, { status: 404 });
    }
    const customCodes = sanitizeCustomLanguages(
      (row.languageConfig as { customLanguages?: unknown } | null)?.customLanguages
    ).map((c) => c.code);
    const known = ["bn", "ar", ...customCodes];
    if (!known.includes(language)) {
      return NextResponse.json({ error: "Unknown language." }, { status: 400 });
    }

    const merged = mergeUiStringOverrides(
      row.uiStringOverrides,
      language,
      entries
    );

    let updated: { uiStringOverrides: unknown };
    try {
      updated = await prisma.storeSetting.update({
        where: { id: STORE_SETTINGS_ID },
        data: { uiStringOverrides: merged },
        select: { uiStringOverrides: true },
      });
    } catch (dbError) {
      if (
        dbError instanceof Prisma.PrismaClientInitializationError ||
        dbError instanceof Prisma.PrismaClientKnownRequestError
      ) {
        return NextResponse.json(
          { error: "Database unavailable. UI strings were not saved." },
          { status: 503 }
        );
      }
      throw dbError;
    }

    try {
      revalidateTag("settings");
      revalidateTag("products");
    } catch {}

    return NextResponse.json({
      ok: true,
      overrides: parseUiStringOverrides(updated.uiStringOverrides),
    });
  } catch (error) {
    return handleApiError(error, "PATCH /api/admin/ui-strings");
  }
}
