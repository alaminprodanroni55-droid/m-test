// lib/stats-config.ts
// Client-safe provenance-counter primitives shared by the admin stats tab,
// the /api/stats route, and the storefront logic. Kept free of server-only
// imports (Prisma) so client bundles can validate counter drafts too.

import type { AdminStatItem, StatLocalizedLabel } from "@/types/admin";

const MAX_COUNTERS = 50;
const MAX_ID_LENGTH = 80;
const MAX_LABEL_LENGTH = 120;
const MAX_AFFIX_LENGTH = 12;

// Starter template surfaced only inside the admin configuration tab while
// nothing has been configured yet — never fabricated for the public store.
export const DEFAULT_STATS: AdminStatItem[] = [
  { id: "stat-1", value: 50000, baseValue: 50000, hybrid: true, label: "VIP Patrons", prefix: "", suffix: "+" },
  { id: "stat-2", value: 120, label: "Countries Delivered", prefix: "", suffix: "+" },
  { id: "stat-3", value: 100, label: "Secure Escrow", prefix: "$", suffix: "M+" },
  { id: "stat-4", value: 30, label: "Years of Heritage", prefix: "", suffix: "+" },
];

// A counter participates in the hybrid calculation (configured base + real
// registered users) when flagged. An explicit boolean always wins so the
// admin toggle can switch any counter — including the legacy `stat-1` — off;
// stores configured before the flag existed keep the legacy id fallback.
export function isHybridStat(item: Pick<AdminStatItem, "hybrid" | "id">): boolean {
  if (typeof item.hybrid === "boolean") return item.hybrid;
  return item.id === "stat-1";
}

function capText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

// Accepts a plain string or a per-locale object; returns null when nothing
// usable remains so label-less counters are dropped instead of rendered.
function sanitizeStatLabel(raw: unknown): string | StatLocalizedLabel | null {
  if (typeof raw === "string") {
    const label = raw.trim().slice(0, MAX_LABEL_LENGTH);
    return label || null;
  }
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const localized: StatLocalizedLabel = {};
    Object.entries(raw as Record<string, unknown>).forEach(([key, value]) => {
      const text = capText(value, MAX_LABEL_LENGTH);
      if (text) localized[key.slice(0, 10)] = text;
    });
    return Object.keys(localized).length > 0 ? localized : null;
  }
  return null;
}

// Clamps to a non-negative integer; garbage and negatives become 0.
function toCount(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.floor(num);
}

// Validates the counters array entry-by-entry: label-less and duplicate-id
// entries are dropped, labels/ids/affixes are length-capped, numbers are
// clamped to non-negative integers, and hybrid counters persist the isolated
// base as the display value so inflated totals can never compound. Unknown
// keys are dropped so the stored shape stays predictable.
export function sanitizeStatsCounters(input: unknown): AdminStatItem[] {
  if (!Array.isArray(input)) return [];

  const seen = new Set<string>();
  const result: AdminStatItem[] = [];

  for (const entry of input.slice(0, MAX_COUNTERS)) {
    if (typeof entry !== "object" || entry === null) continue;
    const item = entry as Record<string, unknown>;

    const label = sanitizeStatLabel(item.label);
    if (!label) continue;

    const id = capText(item.id, MAX_ID_LENGTH) || `stat-${result.length + 1}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const explicitHybrid = typeof item.hybrid === "boolean" ? item.hybrid : undefined;
    const hybrid = isHybridStat({ id, hybrid: explicitHybrid });
    const base = toCount(item.baseValue !== undefined ? item.baseValue : item.value);
    const value = hybrid ? base : toCount(item.value);
    const prefix = capText(item.prefix, MAX_AFFIX_LENGTH);
    const suffix = capText(item.suffix, MAX_AFFIX_LENGTH);

    result.push({
      id,
      label,
      value,
      ...(hybrid || item.baseValue !== undefined ? { baseValue: base } : {}),
      ...(explicitHybrid !== undefined ? { hybrid: explicitHybrid } : {}),
      ...(prefix ? { prefix } : {}),
      ...(suffix ? { suffix } : {}),
    });
  }

  return result;
}
