// lib/sourcing.ts
// Shared helpers for the heritage GPS sourcing map. The sourcingConfig JSON
// column has three historical shapes — a legacy stage array, a stringified
// { enabled, stages } object, and the current { enabled, stages } object —
// so every consumer (form store, storefront map) parses through this module
// to keep the semantics identical.

import type { SourcingStage } from "@/types/ecommerce";

export interface ParsedSourcingConfig {
  enabled: boolean;
  stages: SourcingStage[];
}

// Stable per-stage identifier for React keys and reliable updates.
export function newStageId(): string {
  return `stg-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 8)}`;
}

// Stages loaded from the database may predate stable ids; the admin editor
// needs them for React keys and reliable per-stage updates.
export function withStageIds(stages: SourcingStage[]): SourcingStage[] {
  return stages.map((stage) => (stage.id ? stage : { ...stage, id: newStageId() }));
}

// Derives the human-readable coordinate label from GPS numbers so the
// display string can never drift out of sync with the plotted pin.
export function formatCoordinates(lat: number, lng: number): string {
  const fmt = (value: number, positive: string, negative: string) =>
    `${Math.abs(value).toFixed(2)}° ${value >= 0 ? positive : negative}`;
  return `${fmt(lat, "N", "S")}, ${fmt(lng, "E", "W")}`;
}

export function isValidLatitude(lat: unknown): lat is number {
  return typeof lat === "number" && Number.isFinite(lat) && lat >= -90 && lat <= 90;
}

export function isValidLongitude(lng: unknown): lng is number {
  return typeof lng === "number" && Number.isFinite(lng) && lng >= -180 && lng <= 180;
}

export function parseSourcingConfig(config: unknown): ParsedSourcingConfig {
  if (!config) return { enabled: false, stages: [] };
  try {
    const parsed = typeof config === "string" ? JSON.parse(config) : config;
    if (Array.isArray(parsed)) {
      return { enabled: parsed.length > 0, stages: parsed };
    }
    if (parsed && typeof parsed === "object") {
      const obj = parsed as { enabled?: unknown; stages?: unknown };
      return {
        enabled: obj.enabled !== false,
        stages: Array.isArray(obj.stages) ? (obj.stages as SourcingStage[]) : [],
      };
    }
  } catch (_e) {
    // Malformed JSON is treated as an absent config below.
  }
  return { enabled: false, stages: [] };
}
