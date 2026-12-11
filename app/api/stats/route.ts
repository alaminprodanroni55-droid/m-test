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
import { getStoreStats, isHybridStat } from "@/lib/stats";

type StatsCounterRow = {
  id?: string;
  value?: number;
  baseValue?: number;
} & Record<string, unknown>;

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
    const forAdminConfig = searchParams.get("admin") === "true";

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

    // Sanitize and persist only the base value for hybrid counters to
    // prevent inflation.
    const sanitizedCounters = Array.isArray(body)
      ? body.map((item: StatsCounterRow) => {
          if (isHybridStat(item as { hybrid?: boolean; id: string })) {
            const base = Math.max(
              0,
              Number(item.baseValue !== undefined ? item.baseValue : item.value) || 0
            );
            return {
              ...item,
              value: base,
              baseValue: base,
            };
          }
          return item;
        })
      : body;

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
