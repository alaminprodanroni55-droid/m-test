// lib/pdpFeatures.ts
//
// Single source of truth for whether a PDP feature band should render.
// The gating used to live inside each feature component, which meant the
// parent always rendered the full-bleed PdpBand wrapper — a disabled module
// left ~112-160px of empty band (plus visible border stripes on muted tones).
// The parent now asks these helpers before rendering the band at all.

import { parseSourcingConfig } from "@/lib/sourcing";
import type { Product, StoreSettings, MixAndMatchConfig, PassportConfig } from "@/types/ecommerce";

function parseJsonish<T>(raw: unknown): T | null {
  if (!raw) return null;
  if (typeof raw === "object") return raw as T;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }
  return null;
}

export function parseMixAndMatchConfig(raw: unknown): MixAndMatchConfig | null {
  return parseJsonish<MixAndMatchConfig>(raw);
}

// Mirrors MixAndMatch's own early return: disabled or item-less configs hide
// the module entirely.
export function isMixAndMatchEnabled(product: Product): boolean {
  const config = parseMixAndMatchConfig(product.mixAndMatchConfig);
  return Boolean(config && config.enabled && config.itemIds && config.itemIds.length > 0);
}

export function parsePassportConfig(raw: unknown): PassportConfig | null {
  return parseJsonish<PassportConfig>(raw);
}

// A passport with no admin-entered provenance has nothing to certify.
export function hasPassportProvenance(config: PassportConfig | null): boolean {
  return Boolean(
    config &&
    (config.manufacturingDate || config.factoryLocation || config.masterArtisan || config.sourcingOrigin)
  );
}

export function isPassportEnabled(product: Product): boolean {
  const config = parsePassportConfig(product.passportConfig);
  return Boolean(config && config.enabled !== false && hasPassportProvenance(config));
}

// Mirrors AtelierSourcingMap: a product with no sourcing config falls back to
// the curated category defaults (map shows); an explicit config must be
// enabled and carry at least one stage.
export function isSourcingMapEnabled(product: Product): boolean {
  if (!product.sourcingConfig) return true;
  const { enabled, stages } = parseSourcingConfig(product.sourcingConfig);
  return Boolean(enabled && stages.length > 0);
}

// Store-level toggle for the Co-Shopping Lounge (statsConfig JSON blob);
// absent flag reads as enabled so existing stores keep the feature.
export function isCoShoppingEnabled(storeSettings: StoreSettings | null): boolean {
  if (!storeSettings?.statsConfig) return true;
  const parsed = parseJsonish<Record<string, unknown>>(storeSettings.statsConfig);
  return parsed ? parsed.coShoppingEnabled !== false : true;
}
