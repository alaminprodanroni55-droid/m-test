import type { Prisma } from "@prisma/client";
// app/api/stats/route.ts
//
// Homepage statistics counter endpoint.
// GET (public) returns the configured stats array; the "VIP Patrons" entry
// is overridden with the real user count when it exceeds the configured
// target. PATCH (admin only) updates the counters while preserving the
// other keys (wallet / flash-sale config) stored in the same JSON blob.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { revalidateTag, revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";
import type { AdminStatItem } from "@/types/admin";

type StatsCounterRow = {
  id?: string;
  value?: number;
  baseValue?: number;
} & Record<string, unknown>;

export const dynamic = "force-dynamic";
const DEFAULT_ID = "store-config-default";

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

// Fallback counters shown before an admin has configured anything.
const DEFAULT_STATS: AdminStatItem[] = [
  { id: "stat-1", value: 50000, label: "VIP Patrons", prefix: "", suffix: "+" },
  { id: "stat-2", value: 120, label: "Countries Delivered", prefix: "", suffix: "+" },
  { id: "stat-3", value: 100, label: "Secure Escrow", prefix: "$", suffix: "M+" },
  { id: "stat-4", value: 30, label: "Years of Heritage", prefix: "", suffix: "+" },
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    
    const forAdminConfig = searchParams.get("admin") === "true";

    const setting = await prisma.storeSetting.findUnique({
      where: { id: DEFAULT_ID },
    });

    let stats: AdminStatItem[] = [];

    if (setting?.statsConfig) {
      try {
        const parsed =
          typeof setting.statsConfig === "string"
            ? JSON.parse(setting.statsConfig)
            : setting.statsConfig;

        if (Array.isArray(parsed)) {
          stats = parsed;
        } else if (parsed && Array.isArray(parsed.counters)) {
          stats = parsed.counters;
        }
      } catch {
        stats = [];
      }
    }

    // Unconfigured counters are never fabricated for the public storefront —
    // it renders nothing until the admin configures them. The admin
    // configuration tab still receives the default list as a starter template.
    if (stats.length === 0 && forAdminConfig) {
      stats = DEFAULT_STATS;
    }

    // Query genuine registered user count from the database
    const realUserCount = await prisma.user.count().catch(() => 0);

    // Hybrid calculation logic: Add configured base value and actual user count
    const formattedStats = stats.map((item) => {
      if (item.id === "stat-1") {
        const rawBase = item.baseValue !== undefined ? item.baseValue : item.value;
        const base = Math.max(0, Number(rawBase) || 0);
        const total = base + realUserCount;

        return {
          ...item,
          // Storefront visitors and logged-in admins browsing the store receive the combined live total (base + real users).
          // Only the admin configuration tab (?admin=true) receives the isolated base value to prevent compounding.
          value: forAdminConfig ? base : total,
          baseValue: base,
          realCount: realUserCount,
          totalDisplayValue: total,
        };
      }
      return item;
    });

    return NextResponse.json(formattedStats);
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

    // Sanitize and persist only base value for stat-1 to prevent inflation
    const sanitizedCounters = Array.isArray(body)
      ? body.map((item: StatsCounterRow) => {
          if (item.id === "stat-1") {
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

    const existing = await prisma.storeSetting.findUnique({ where: { id: DEFAULT_ID } });
    let currentConfig: Record<string, unknown> = {};

    if (existing?.statsConfig) {
      try {
        const parsed = typeof existing.statsConfig === "string"
          ? JSON.parse(existing.statsConfig)
          : existing.statsConfig;
        if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
          currentConfig = parsed;
        }
      } catch {}
    }

    currentConfig.counters = sanitizedCounters;

    await prisma.storeSetting.upsert({
      where: { id: DEFAULT_ID },
      update: { statsConfig: currentConfig as unknown as Prisma.InputJsonValue },
      create: {
        id: DEFAULT_ID,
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
