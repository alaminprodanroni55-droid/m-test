// lib/cashback.ts
//
// Pure helpers for the cashback wallet arithmetic used by the admin order
// pipeline. Extracted from the order-update route so the store's cashback
// rules are unit-testable and shared instead of buried in a handler.
//
// Rules (matching the admin dashboard's statsConfig):
// - `enabled: false` disables the wallet credits entirely.
// - `cashbackPercent` defaults to 5 when absent or unparsable.
// - The credited amount is Math.round(total * percent / 100); a zero or
//   negative percentage, or an unparsable total, credits nothing.

const DEFAULT_CASHBACK_PERCENT = 5;

export interface StatsConfig {
  enabled?: boolean;
  cashbackPercent?: number;
}

export interface CashbackPolicy {
  cashbackPercent: number;
  walletEnabled: boolean;
}

export function parseStatsConfig(raw: unknown): CashbackPolicy {
  if (raw === null || raw === undefined || raw === "") {
    return { cashbackPercent: DEFAULT_CASHBACK_PERCENT, walletEnabled: true };
  }
  try {
    const parsed: StatsConfig =
      typeof raw === "string" ? JSON.parse(raw) : (raw as StatsConfig);
    return {
      cashbackPercent: Number(parsed?.cashbackPercent ?? DEFAULT_CASHBACK_PERCENT),
      walletEnabled: parsed?.enabled !== false,
    };
  } catch {
    return { cashbackPercent: DEFAULT_CASHBACK_PERCENT, walletEnabled: true };
  }
}

export function calcCashbackAmount(orderTotal: number, percent: number): number {
  const total = Number(orderTotal);
  const pct = Number(percent);
  if (!Number.isFinite(total) || !Number.isFinite(pct) || total <= 0 || pct <= 0) {
    return 0;
  }
  return Math.round(total * (pct / 100));
}

export function normalizeCashbackEmail(email?: string | null): string | null {
  const clean = (email ?? "").trim().toLowerCase();
  return clean ? clean : null;
}
