// __tests__/unit/cashback.test.ts
// Verifies the cashback wallet arithmetic helpers from lib/cashback.ts:
// statsConfig parsing (percentage + enabled flag, safe defaults), the
// Math.round(total * percent / 100) rule with guard rails, and the email
// normalization used for wallet lookups.

import { calcCashbackAmount, normalizeCashbackEmail, parseStatsConfig } from "@/lib/cashback";

describe("parseStatsConfig", () => {
  it("defaults to a 5% wallet-enabled policy for missing config", () => {
    expect(parseStatsConfig(null)).toEqual({ cashbackPercent: 5, walletEnabled: true });
    expect(parseStatsConfig(undefined)).toEqual({ cashbackPercent: 5, walletEnabled: true });
    expect(parseStatsConfig("")).toEqual({ cashbackPercent: 5, walletEnabled: true });
  });

  it("reads the percentage and enabled flag from an object config", () => {
    expect(parseStatsConfig({ enabled: true, cashbackPercent: 12 })).toEqual({
      cashbackPercent: 12,
      walletEnabled: true,
    });
    expect(parseStatsConfig({ enabled: false, cashbackPercent: 12 })).toEqual({
      cashbackPercent: 12,
      walletEnabled: false,
    });
  });

  it("parses a JSON string config", () => {
    expect(parseStatsConfig('{"enabled":true,"cashbackPercent":10}')).toEqual({
      cashbackPercent: 10,
      walletEnabled: true,
    });
  });

  it("defaults a missing percentage to 5 and falls back on unparsable JSON", () => {
    expect(parseStatsConfig('{"enabled":true}')).toEqual({ cashbackPercent: 5, walletEnabled: true });
    expect(parseStatsConfig("not-json{")).toEqual({ cashbackPercent: 5, walletEnabled: true });
  });
});

describe("calcCashbackAmount", () => {
  it("credits Math.round(total * percent / 100)", () => {
    expect(calcCashbackAmount(1000, 5)).toBe(50);
    expect(calcCashbackAmount(999, 5)).toBe(50);
    expect(calcCashbackAmount(149.99, 7.5)).toBe(11);
  });

  it("credits nothing for zero, negative or unparsable inputs", () => {
    expect(calcCashbackAmount(1000, 0)).toBe(0);
    expect(calcCashbackAmount(1000, -3)).toBe(0);
    expect(calcCashbackAmount(0, 5)).toBe(0);
    expect(calcCashbackAmount(Number.NaN, 5)).toBe(0);
    expect(calcCashbackAmount(1000, Number.NaN)).toBe(0);
  });
});

describe("normalizeCashbackEmail", () => {
  it("trims and lowercases wallet lookup emails", () => {
    expect(normalizeCashbackEmail("  Patron@MAISON.com ")).toBe("patron@maison.com");
  });

  it("returns null for blank input", () => {
    expect(normalizeCashbackEmail("   ")).toBeNull();
    expect(normalizeCashbackEmail(undefined)).toBeNull();
    expect(normalizeCashbackEmail(null)).toBeNull();
  });
});
