// app/api/admin/theme-settings/route.ts
import { requireAdmin } from "@/lib/api/requireAdmin";
// This API endpoint manages the theme configuration for the store. It provides
// GET and PATCH methods to retrieve and update the theme settings stored in the
// database. The settings are stored as a JSON object in the StoreSetting model
// under the themeSettings field. The endpoint requires admin authentication for
// write operations.

import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DEFAULT_THEME } from "@/types/theme";
import { sanitizeThemeSettings } from "@/lib/theme-settings";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

const DEFAULT_ID = "store-config-default";

// GET handler: retrieves the current theme settings from the database.
// If no settings exist, it returns the default theme configuration.
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const setting = await prisma.storeSetting.findUnique({
      where: { id: DEFAULT_ID },
    });

    if (setting && setting.themeSettings) {
      const theme =
        typeof setting.themeSettings === "string"
          ? JSON.parse(setting.themeSettings)
          : setting.themeSettings;
      return NextResponse.json(sanitizeThemeSettings(theme));
    }

    return NextResponse.json(DEFAULT_THEME);
  } catch (error) {
    return handleApiError(error, "Fetch Theme Settings");
  }
}

// PATCH handler: updates the theme settings. Requires admin authentication.
// The request body should contain the full theme configuration object.
export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    // Field-by-field sanitization: invalid colors/enums fall back to the
    // defaults and unknown keys are dropped before anything is persisted.
    const body = sanitizeThemeSettings(await request.json()) as unknown as Prisma.InputJsonValue;

    // Upsert the settings record, updating the themeSettings field with the
    // sanitized payload. The record is automatically created if it doesn't exist.
    const updated = await prisma.storeSetting.upsert({
      where: { id: DEFAULT_ID },
      update: { themeSettings: body },
      create: {
        id: DEFAULT_ID,
        themeSettings: body,
      },
    });

    const theme =
      typeof updated.themeSettings === "string"
        ? JSON.parse(updated.themeSettings)
        : updated.themeSettings;

    return NextResponse.json(sanitizeThemeSettings(theme));
  } catch (error) {
    return handleApiError(error, "Save Theme Settings");
  }
}
