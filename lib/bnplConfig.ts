// Sanitizes a product's BNPL configuration so downstream installment math
// never receives zero, negative, fractional or NaN counts. Admin UI selects
// only offer valid values, but configs saved via API or imported JSON may
// contain malformed numbers.
import type { BnplConfig } from "@/types/ecommerce";

const positiveInt = (value: unknown, fallback: number): number => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const positiveIntList = (value: unknown, fallback: number[]): number[] => {
  if (!Array.isArray(value)) return fallback;
  const cleaned = Array.from(
    new Set(
      value
        .map((m) => Math.floor(Number(m)))
        .filter((m) => Number.isFinite(m) && m > 0)
    )
  ).sort((a, b) => a - b);
  return cleaned.length > 0 ? cleaned : fallback;
};

export const DEFAULT_BNPL_CONFIG: BnplConfig = {
  enabled: true,
  enableKlarna: true,
  klarnaInstallments: 4,
  enableAfterpay: true,
  afterpayInstallments: 3,
  enableEmi: true,
  emiTenures: [3, 6, 12, 24],
};

export function sanitizeBnplConfig(raw: unknown): BnplConfig {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_BNPL_CONFIG };
  }
  const config = raw as BnplConfig;
  return {
    ...config,
    klarnaInstallments: positiveInt(
      config.klarnaInstallments ?? DEFAULT_BNPL_CONFIG.klarnaInstallments,
      4
    ),
    afterpayInstallments: positiveInt(
      config.afterpayInstallments ?? DEFAULT_BNPL_CONFIG.afterpayInstallments,
      3
    ),
    installments:
      config.installments === undefined
        ? undefined
        : positiveInt(config.installments, 4),
    emiTenures: positiveIntList(config.emiTenures, [3, 6, 12, 24]),
    cardlessTenures:
      config.cardlessTenures === undefined
        ? undefined
        : positiveIntList(config.cardlessTenures, [3, 6]),
  };
}
