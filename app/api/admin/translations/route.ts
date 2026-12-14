// app/api/admin/translations/route.ts
import { requireAdmin } from "@/lib/api/requireAdmin";
//
// Admin endpoint for managing per-language content overrides stored in each
// translatable model's `translations` JSON column. A PUT request merges the
// submitted field values for one language into the existing JSON blob, so
// unrelated language entries or fields are never lost.
//
// Only the `admin` role can read or write here. Fields are whitelisted per
// model in `lib/i18n-content.ts`.

import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { handleApiError } from "@/lib/error-handler";
import type {
  TranslatableModel,
  LocalizedTranslations} from "@/lib/i18n-content";
import {
  TRANSLATABLE_FIELDS,
  STORE_SETTING_TRANSLATION_MODELS,
  sanitizeTranslationValues,
} from "@/lib/i18n-content";
import { sanitizeCustomLanguages } from "@/lib/custom-languages";

export const dynamic = "force-dynamic";

// There is exactly one store settings row, addressed by this fixed id.
const STORE_SETTINGS_ID = "store-config-default";

interface TranslationsRequestBody {
  model: TranslatableModel;
  id: string;
  language: string;
  values: Record<string, string>;
}

const TranslationsSchema = z.object({
  model: z.string().min(1).max(80),
  id: z.string().min(1).max(120),
  language: z.string().min(2).max(5),
  values: z.record(z.string().max(200), z.string().max(10000)),
});

function parseTranslations(raw: unknown): LocalizedTranslations {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return {};
  return raw as LocalizedTranslations;
}

export async function PUT(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {

    const parsed = TranslationsSchema.parse(await request.json());
    const body = parsed as unknown as TranslationsRequestBody;
    const { model, id, language } = body;

    if (!TRANSLATABLE_FIELDS[model]) {
      return NextResponse.json({ error: "Invalid model." }, { status: 400 });
    }
    // Accept the built-in Bengali/Arabic plus any buyer-configured custom
    // language, so the Content Translations tab edits exactly the languages
    // the storefront offers. English stays out — it lives in the base columns.
    const allowedLanguages = new Set(["bn", "ar"]);
    if (!allowedLanguages.has(language)) {
      try {
        const settingsRow = await prisma.storeSetting.findUnique({
          where: { id: STORE_SETTINGS_ID },
          select: { languageConfig: true },
        });
        const config = settingsRow?.languageConfig as { customLanguages?: unknown } | null;
        for (const custom of sanitizeCustomLanguages(config?.customLanguages)) {
          allowedLanguages.add(custom.code);
        }
      } catch {
        // Settings unavailable — fall back to the built-in languages only.
      }
    }
    if (!allowedLanguages.has(language)) {
      return NextResponse.json(
        { error: "Language must be bn, ar, or an enabled custom language. Base (en) content lives in the model columns." },
        { status: 400 }
      );
    }
    const values = sanitizeTranslationValues(model, body.values);
    const langKey = language;

    let updated: { translations: unknown } | null;
    try {
      if (model === "heroSlide") {
        const row = await prisma.heroSlide.findUnique({ where: { id } });
        if (!row) return NextResponse.json({ error: "Hero slide not found." }, { status: 404 });
        const merged = parseTranslations(row.translations);
        merged[langKey] = values;
        updated = await prisma.heroSlide.update({
          where: { id },
          data: { translations: merged },
          select: { translations: true },
        });
      } else if (model === "blogPost") {
        const row = await prisma.blogPost.findUnique({ where: { id } });
        if (!row) return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
        const merged = parseTranslations(row.translations);
        merged[langKey] = values;
        updated = await prisma.blogPost.update({
          where: { id },
          data: { translations: merged },
          select: { translations: true },
        });
      } else if (model === "lookbook") {
        const row = await prisma.lookbook.findUnique({ where: { id } });
        if (!row) return NextResponse.json({ error: "Lookbook entry not found." }, { status: 404 });
        const merged = parseTranslations(row.translations);
        merged[langKey] = values;
        updated = await prisma.lookbook.update({
          where: { id },
          data: { translations: merged },
          select: { translations: true },
        });
      } else if (model === "faq") {
        const row = await prisma.faq.findUnique({ where: { id } });
        if (!row) return NextResponse.json({ error: "FAQ item not found." }, { status: 404 });
        const merged = parseTranslations(row.translations);
        merged[langKey] = values;
        updated = await prisma.faq.update({
          where: { id },
          data: { translations: merged },
          select: { translations: true },
        });
      } else if (model === "outlet") {
        const row = await prisma.storeOutlet.findUnique({ where: { id } });
        if (!row) return NextResponse.json({ error: "Outlet not found." }, { status: 404 });
        const merged = parseTranslations(row.translations);
        merged[langKey] = values;
        updated = await prisma.storeOutlet.update({
          where: { id },
          data: { translations: merged },
          select: { translations: true },
        });
      } else if (model === "paymentMethod") {
        const row = await prisma.customPaymentMethod.findUnique({ where: { id } });
        if (!row) return NextResponse.json({ error: "Payment method not found." }, { status: 404 });
        const merged = parseTranslations(row.translations);
        merged[langKey] = values;
        updated = await prisma.customPaymentMethod.update({
          where: { id },
          data: { translations: merged },
          select: { translations: true },
        });
      } else if (model === "sizeChart") {
        const row = await prisma.sizeChartTemplate.findUnique({ where: { id } });
        if (!row) return NextResponse.json({ error: "Size chart not found." }, { status: 404 });
        const merged = parseTranslations(row.translations);
        merged[langKey] = values;
        updated = await prisma.sizeChartTemplate.update({
          where: { id },
          data: { translations: merged },
          select: { translations: true },
        });
      } else if (STORE_SETTING_TRANSLATION_MODELS.has(model)) {
        const row = await prisma.storeSetting.findUnique({ where: { id: STORE_SETTINGS_ID } });
        if (!row) return NextResponse.json({ error: "Store settings not found." }, { status: 404 });
        const merged = parseTranslations(row.translations);
        // Section models share one translations column: merge the submitted
        // fields into the language entry so saving one section never wipes
        // another section's overrides for that language.
        merged[langKey] = { ...(merged[langKey] || {}), ...values };
        updated = await prisma.storeSetting.update({
          where: { id: STORE_SETTINGS_ID },
          data: { translations: merged },
          select: { translations: true },
        });
      } else {
        const row = await prisma.product.findUnique({ where: { id: Number(id) } });
        if (!row) return NextResponse.json({ error: "Product not found." }, { status: 404 });
        const merged = parseTranslations(row.translations);
        merged[langKey] = values;
        updated = await prisma.product.update({
          where: { id: Number(id) },
          data: { translations: merged },
          select: { translations: true },
        });
      }
    } catch (dbError) {
      if (
        dbError instanceof Prisma.PrismaClientInitializationError ||
        dbError instanceof Prisma.PrismaClientKnownRequestError
      ) {
        return NextResponse.json(
          { error: "Database unavailable. Translations were not saved." },
          { status: 503 }
        );
      }
      throw dbError;
    }

    try {
      revalidateTag("products");
      revalidateTag("settings");
      // Outlet translations feed the storefront store-locator cache.
      if (model === "outlet") revalidateTag("outlets");
    } catch {}

    return NextResponse.json({ ok: true, translations: updated.translations });
  } catch (error) {
    return handleApiError(error, "PUT /api/admin/translations");
  }
}
