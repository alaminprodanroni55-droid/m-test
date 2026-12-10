// __tests__/unit/currency.test.ts
// Verifies Stripe currency resolution (symbols, zero/three-decimal handling)
// and the live forex engine's USD short-circuit plus offline fallback.

import { resolveStripeCurrencyDetails, getLiveExchangeRate } from "@/lib/currency";

describe("resolveStripeCurrencyDetails", () => {
  it("defaults to USD with a 100 multiplier", () => {
    expect(resolveStripeCurrencyDetails()).toEqual({
      isoCode: "usd",
      multiplier: 100,
      isZeroDecimal: false,
      isThreeDecimal: false,
    });
  });

  it("maps currency symbols to ISO codes", () => {
    expect(resolveStripeCurrencyDetails("$").isoCode).toBe("usd");
    expect(resolveStripeCurrencyDetails("€").isoCode).toBe("eur");
    expect(resolveStripeCurrencyDetails("৳").isoCode).toBe("bdt");
    expect(resolveStripeCurrencyDetails("TK").isoCode).toBe("bdt");
  });

  it("marks JPY as zero-decimal with multiplier 1", () => {
    const jpy = resolveStripeCurrencyDetails("JPY");
    expect(jpy.multiplier).toBe(1);
    expect(jpy.isZeroDecimal).toBe(true);
    expect(jpy.isoCode).toBe("jpy");
  });

  it("marks BHD as three-decimal with multiplier 1000", () => {
    const bhd = resolveStripeCurrencyDetails("bhd");
    expect(bhd.multiplier).toBe(1000);
    expect(bhd.isThreeDecimal).toBe(true);
    expect(bhd.isoCode).toBe("bhd");
  });

  it("normalizes unknown codes to lowercase ISO with the default multiplier", () => {
    expect(resolveStripeCurrencyDetails("  eur ")).toEqual({
      isoCode: "eur",
      multiplier: 100,
      isZeroDecimal: false,
      isThreeDecimal: false,
    });
  });
});

describe("getLiveExchangeRate", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("short-circuits USD and unknown/empty codes to 1.0 without fetching", async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    await expect(getLiveExchangeRate("USD")).resolves.toBe(1.0);
    await expect(getLiveExchangeRate("")).resolves.toBe(1.0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns the live rate when the API answers successfully", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ result: "success", rates: { EUR: 0.9 } }),
    }) as unknown as typeof fetch;
    await expect(getLiveExchangeRate("eur")).resolves.toBeCloseTo(0.9);
  });

  it("falls back to the built-in rate when the API shape is unexpected", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ result: "error" }),
    }) as unknown as typeof fetch;
    await expect(getLiveExchangeRate("BDT")).resolves.toBe(120.5);
  });

  it("falls back when the network request throws", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    global.fetch = jest.fn().mockRejectedValue(new Error("offline")) as unknown as typeof fetch;
    await expect(getLiveExchangeRate("JPY")).resolves.toBe(155.0);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("falls back to 1.0 for codes absent from the fallback table", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
    }) as unknown as typeof fetch;
    await expect(getLiveExchangeRate("XYZ")).resolves.toBe(1.0);
    warn.mockRestore();
  });
});
