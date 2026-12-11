// lib/stats.ts
//
// Shared provenance-counter logic for the homepage Stats & Provenance
// section. Used by both the REST endpoint (app/api/stats/route.ts) and the
// server-rendered homepage (app/page.tsx) so the storefront HTML contains
// the real counters on first paint instead of waiting for a client fetch.

import { prisma } from "@/lib/prisma";
import type { AdminStatItem } from "@/types/admin";

const STORE_CONFIG_ID = "store-config-default";

// Starter template surfaced only inside the admin configuration tab while
// nothing has been configured yet — never fabricated for the public store.
export const DEFAULT_STATS: AdminStatItem[] = [
  { id: "stat-1", value: 50000, baseValue: 50000, hybrid: true, label: "VIP Patrons", prefix: "", suffix: "+" },
  { id: "stat-2", value: 120, label: "Countries Delivered", prefix: "", suffix: "+" },
  { id: "stat-3", value: 100, label: "Secure Escrow", prefix: "$", suffix: "M+" },
  { id: "stat-4", value: 30, label: "Years of Heritage", prefix: "", suffix: "+" },
];

// A counter participates in the hybrid calculation (configured base + real
// registered users) when flagged, with the legacy `stat-1` id kept as a
// fallback for stores configured before the flag existed.
export function isHybridStat(item: Pick<AdminStatItem, "hybrid" | "id">): boolean {
  return item.hybrid === true || item.id === "stat-1";
}

// Accepts the raw statsConfig blob (string or object) and returns the
// configured counters array; unparseable or wrong-shaped data yields [].
export function parseStatsConfig(raw: unknown): AdminStatItem[] {
  if (raw === null || raw === undefined) return [];
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;

    if (Array.isArray(parsed)) return parsed as AdminStatItem[];
    if (parsed && typeof parsed === "object" && Array.isArray((parsed as { counters?: unknown }).counters)) {
      return (parsed as { counters: AdminStatItem[] }).counters;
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
