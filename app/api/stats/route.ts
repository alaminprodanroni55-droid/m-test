import type { Prisma } from "@prisma/client";
// app/api/stats/route.ts
//
// Homepage statistics counter endpoint.
// GET (public) returns the configured stats array; hybrid-flagged entries
// (e.g. "VIP Patrons") are overridden with the real user count when it
// exceeds the configured target. PATCH (admin only) updates the counters
// while preserving the other keys (wallet / flash-sale config) stored in
// the same JSON blob.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { revalidateTag, revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";
import { getStoreStats, sanitizeStatsCounters } from "@/lib/stats";

export const dynamic = "force-dynamic";
const STORE_CONFIG_ID = "store-config-default";

// Counters can arrive as the full array (the dashboard always sends this form)
// or the legacy object form; both are gated but kept flexible on unknown keys.
const StatsPatchSchema = z.union([
  z
    .array(z.object({ id: z.string().max(80), value: z.number().optional(), baseValue: z.number().optional() }).passthrough())
    .min(1)
    .max(50),
  z
    .object({ id: z.string().max(80), value: z.number().optional(), baseValue: z.number().optional() })
    .and(z.record(z.string(), z.unknown())),
]);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    // The isolated base values (un-inflated hybrid numbers) are only served
    // to authenticated admins; anonymous callers always receive the public
    // storefront view so the base figures never leak.
    const session = await getServerSession(authOptions);
    const forAdminConfig =
      searchParams.get("admin") === "true" && session?.user?.role === "admin";

    const stats = await getStoreStats(forAdminConfig);

    return NextResponse.json(stats);
  } catch (error) {
    return handleApiError(error, "Fetch Stats");
  }
}

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = StatsPatchSchema.parse(await request.json());

    // Server-side sanitization: label-less/duplicate counters are dropped,
    // labels and affixes are length-capped, numbers clamp to non-negative
    // integers, and hybrid counters persist only the isolated base value so
    // inflated totals can never compound.
    const sanitizedCounters = sanitizeStatsCounters(body);
    if (sanitizedCounters.length === 0) {
      return NextResponse.json(
        { error: "At least one counter with a label is required." },
        { status: 400 }
      );
    }

    const existing = await prisma.storeSetting.findUnique({ where: { id: STORE_CONFIG_ID } });

    const currentConfig = normalizeConfigObject(existing?.statsConfig) ?? {};

    currentConfig.counters = sanitizedCounters;

    await prisma.storeSetting.upsert({
      where: { id: STORE_CONFIG_ID },
      update: { statsConfig: currentConfig as unknown as Prisma.InputJsonValue },
      create: {
        id: STORE_CONFIG_ID,
        statsConfig: currentConfig as unknown as Prisma.InputJsonValue,
      },
    });

    try {
      revalidateTag("settings");
      revalidatePath("/");
    } catch {}

    return NextResponse.json(sanitizedCounters);
  } catch (error) {
    return handleApiError(error, "Update Stats");
  }
}

// Keeps the non-counter keys of the statsConfig blob (wallet config etc.)
// when it is a plain object; array-shaped blobs start a fresh object.
function normalizeConfigObject(raw: unknown): Record<string, unknown> | null {
  if (raw === null || raw === undefined) return null;
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {}
  return null;
}
