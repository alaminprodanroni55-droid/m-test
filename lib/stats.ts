// lib/stats.ts
//
// Shared provenance-counter logic for the homepage Stats & Provenance
// section. Used by both the REST endpoint (app/api/stats/route.ts) and the
// server-rendered homepage (app/page.tsx) so the storefront HTML contains
// the real counters on first paint instead of waiting for a client fetch.
// The client-safe primitives (defaults, hybrid flag, sanitization) live in
// lib/stats-config.ts and are re-exported here for existing consumers.

import { prisma } from "@/lib/prisma";
import type { AdminStatItem } from "@/types/admin";
import { DEFAULT_STATS, isHybridStat, sanitizeStatsCounters } from "@/lib/stats-config";

export { DEFAULT_STATS, isHybridStat, sanitizeStatsCounters };

const STORE_CONFIG_ID = "store-config-default";

// Accepts the raw statsConfig blob (string or object) and returns the
// sanitized configured counters array; unparseable or wrong-shaped data
// yields [].
export function parseStatsConfig(raw: unknown): AdminStatItem[] {
  if (raw === null || raw === undefined) return [];
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;

    if (Array.isArray(parsed)) return sanitizeStatsCounters(parsed);
    if (parsed && typeof parsed === "object" && Array.isArray((parsed as { counters?: unknown }).counters)) {
      return sanitizeStatsCounters((parsed as { counters: AdminStatItem[] }).counters);
    }
  } catch {}

  return [];
}

// Resolves the public (or admin-facing) counters list, applying the hybrid
// base + real-user-count overlay for flagged entries.
export async function getStoreStats(forAdminConfig: boolean): Promise<AdminStatItem[]> {
  const setting = await prisma.storeSetting.findUnique({
    where: { id: STORE_CONFIG_ID },
  });

  let stats = parseStatsConfig(setting?.statsConfig);

  if (stats.length === 0) {
    return forAdminConfig ? DEFAULT_STATS : [];
  }

  const realUserCount = await prisma.user.count().catch(() => 0);

  return stats.map((item) => {
    if (isHybridStat(item)) {
      const rawBase = item.baseValue !== undefined ? item.baseValue : item.value;
      const base = Math.max(0, Number(rawBase) || 0);
      const total = base + realUserCount;

      return {
        ...item,
        // Storefront visitors and logged-in admins browsing the store receive
        // the combined live total (base + real users). Only the admin
        // configuration tab (?admin=true) receives the isolated base value to
        // prevent compounding.
        value: forAdminConfig ? base : total,
        baseValue: base,
        realCount: realUserCount,
        totalDisplayValue: total,
      };
    }
    return item;
  });
}
