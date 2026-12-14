// app/api/admin/homepage-sections/route.ts
import { requireAdmin } from "@/lib/api/requireAdmin";
// This API endpoint manages the homepage layout configuration stored in the
// store settings. It provides GET and PATCH methods to retrieve and update
// the order and visibility of homepage sections. The data is stored as a JSON
// array in the StoreSetting model. On successful updates, it revalidates the
// cache for the settings tag and the homepage path to reflect changes instantly.

import { NextResponse } from "next/server";
import { revalidateTag, revalidatePath } from "next/cache"; // Cache revalidation utilities for on-demand purging.
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";
import { sanitizeHomepageLayout } from "@/lib/homepage-layout";
import { z } from "zod";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";
const DEFAULT_ID = "store-config-default";

// Zod schema for validating the homepage sections array shape and size. The
// sanitized result additionally drops duplicate/unknown ids and merges any
// missing default sections.
const HomepageSectionSchema = z.array(
  z.object({
    id: z.string().min(1, "Section ID is required").max(64),
    label: z.string().min(1, "Section label is required").max(120),
    enabled: z.boolean(),
  })
).max(64);

// GET handler: retrieves the current homepage layout from the database,
// falling back to default sections if no configuration exists.
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const setting = await prisma.storeSetting.findUnique({
      where: { id: DEFAULT_ID },
    });

    if (setting && setting.homepageLayout) {
      const layout =
        typeof setting.homepageLayout === "string"
          ? JSON.parse(setting.homepageLayout)
          : setting.homepageLayout;
      return NextResponse.json(sanitizeHomepageLayout(layout));
    }

    return NextResponse.json(sanitizeHomepageLayout(null));
  } catch (error) {
    return handleApiError(error, "Fetch Homepage Sections");
  }
}

// PATCH handler: updates the homepage layout configuration.
// Requires admin authentication. On success, it purges the cache for
// settings and the homepage so that changes are immediately reflected.
export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = await request.json();
    const validData = sanitizeHomepageLayout(HomepageSectionSchema.parse(body));

    const updated = await prisma.storeSetting.upsert({
      where: { id: DEFAULT_ID },
      update: { homepageLayout: validData as unknown as Prisma.InputJsonValue },
      create: {
        id: DEFAULT_ID,
        homepageLayout: validData as unknown as Prisma.InputJsonValue,
      },
    });

    // Trigger on-demand cache revalidation to ensure the homepage and settings
    // reflect the new layout immediately.
    revalidateTag("settings");
    revalidatePath("/");

    const layout =
      typeof updated.homepageLayout === "string"
        ? JSON.parse(updated.homepageLayout)
        : updated.homepageLayout;

    return NextResponse.json(sanitizeHomepageLayout(layout));
  } catch (error) {
    return handleApiError(error, "Save Homepage Layout");
  }
}
