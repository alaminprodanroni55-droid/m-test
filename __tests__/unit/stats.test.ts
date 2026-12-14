// __tests__/unit/stats.test.ts
// Verifies the shared provenance-counter logic from lib/stats.ts: the
// statsConfig blob parsing (array / {counters} / JSON string forms), the
// hybrid flag detection (flag + legacy stat-1 id), and the public vs admin
// resolution with the base + real-user overlay.

jest.mock("@/lib/prisma", () => ({
  prisma: {
    storeSetting: {
      findUnique: jest.fn(),
    },
    user: {
      count: jest.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";
import { DEFAULT_STATS, getStoreStats, isHybridStat, parseStatsConfig, sanitizeStatsCounters } from "@/lib/stats";

const mockedFindUnique = prisma.storeSetting.findUnique as jest.Mock;
const mockedUserCount = prisma.user.count as jest.Mock;

const CONFIGURED_COUNTERS = [
  { id: "stat-1", value: 50000, baseValue: 50000, hybrid: true, label: "VIP Patrons", suffix: "+" },
  { id: "stat-2", value: 120, label: "Countries Delivered", suffix: "+" },
];

beforeEach(() => {
  jest.clearAllMocks();
  mockedUserCount.mockResolvedValue(0);
});

describe("parseStatsConfig", () => {
  it("returns an empty list for missing config", () => {
    expect(parseStatsConfig(null)).toEqual([]);
    expect(parseStatsConfig(undefined)).toEqual([]);
    expect(parseStatsConfig("")).toEqual([]);
  });

  it("passes a stored array through", () => {
    expect(parseStatsConfig(CONFIGURED_COUNTERS)).toEqual(CONFIGURED_COUNTERS);
  });

  it("parses a JSON string array", () => {
    expect(parseStatsConfig(JSON.stringify(CONFIGURED_COUNTERS))).toEqual(CONFIGURED_COUNTERS);
  });

  it("reads the counters array out of the wrapped object form", () => {
    expect(parseStatsConfig({ counters: CONFIGURED_COUNTERS })).toEqual(CONFIGURED_COUNTERS);
    expect(parseStatsConfig(JSON.stringify({ counters: CONFIGURED_COUNTERS }))).toEqual(
      CONFIGURED_COUNTERS
    );
  });

  it("returns an empty list for unparsable or wrong-shaped data", () => {
    expect(parseStatsConfig("not-json{")).toEqual([]);
    expect(parseStatsConfig(42)).toEqual([]);
    expect(parseStatsConfig({ noCountersKey: true })).toEqual([]);
    expect(parseStatsConfig({ counters: "not-an-array" })).toEqual([]);
  });

  it("sanitizes the extracted counters array", () => {
    expect(
      parseStatsConfig({ counters: [{ id: "stat-9", value: 5 }, { id: "stat-2", value: 10, label: "Kept" }] })
    ).toEqual([{ id: "stat-2", label: "Kept", value: 10 }]);
  });
});

describe("isHybridStat", () => {
  it("is true for explicitly flagged counters", () => {
    expect(isHybridStat({ id: "stat-9", hybrid: true })).toBe(true);
  });

  it("keeps the legacy stat-1 id behaving as hybrid", () => {
    expect(isHybridStat({ id: "stat-1" })).toBe(true);
  });

  it("is false for plain counters", () => {
    expect(isHybridStat({ id: "stat-2", hybrid: false })).toBe(false);
  });

  it("lets an explicit false override the legacy stat-1 id fallback", () => {
    expect(isHybridStat({ id: "stat-1", hybrid: false })).toBe(false);
    expect(isHybridStat({ id: "stat-1", hybrid: true })).toBe(true);
  });
});

describe("sanitizeStatsCounters", () => {
  it("drops label-less entries and keeps valid ones", () => {
    const result = sanitizeStatsCounters([
      { id: "stat-9", value: 5 },
      { id: "stat-2", value: 120, label: "Countries Delivered" },
    ]);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: "stat-2", label: "Countries Delivered", value: 120 });
  });

  it("clamps numbers to non-negative integers and repairs garbage values", () => {
    const result = sanitizeStatsCounters([
      { id: "stat-1", value: -50, baseValue: 12.9, hybrid: true, label: "VIP" },
      { id: "stat-2", value: "not-a-number", label: "Broken" },
    ]);
    expect(result[0]).toMatchObject({ value: 12, baseValue: 12 });
    expect(result[1].value).toBe(0);
  });

  it("normalizes hybrid counters to the isolated base so totals never compound", () => {
    const result = sanitizeStatsCounters([
      { id: "stat-1", value: 99999, baseValue: 500, hybrid: true, label: "VIP Patrons" },
    ]);
    expect(result[0].value).toBe(500);
    expect(result[0].baseValue).toBe(500);
  });

  it("caps labels, affixes, ids, and the counter list", () => {
    const many = Array.from({ length: 60 }, (_, i) => ({
      id: `stat-${i + 1}`,
      value: i,
      label: "x".repeat(500),
      prefix: "$".repeat(100),
      suffix: "+".repeat(100),
    }));
    const result = sanitizeStatsCounters(many);
    expect(result).toHaveLength(50);
    expect((result[0].label as string).length).toBe(120);
    expect(result[0].prefix).toHaveLength(12);
    expect(result[0].suffix).toHaveLength(12);
    expect((result[0].id as string).length).toBeLessThanOrEqual(80);
  });

  it("drops duplicate ids and assigns fallback ids when missing", () => {
    const result = sanitizeStatsCounters([
      { value: 1, label: "First" },
      { id: "dup", value: 2, label: "Dup" },
      { id: "dup", value: 3, label: "Dup Again" },
    ]);
    expect(result).toHaveLength(2);
    expect(result[0].id).toBe("stat-1");
    expect(result[1].label).toBe("Dup");
  });

  it("keeps per-locale label objects with capped values", () => {
    const result = sanitizeStatsCounters([
      { id: "stat-1", value: 1, label: { en: "VIP Patrons", bn: "ভিআইপি", ar: "   " } },
    ]);
    expect(result[0].label).toEqual({ en: "VIP Patrons", bn: "ভিআইপি" });
  });

  it("returns an empty list for non-array input", () => {
    expect(sanitizeStatsCounters(null)).toEqual([]);
    expect(sanitizeStatsCounters("nope")).toEqual([]);
    expect(sanitizeStatsCounters({ counters: [] })).toEqual([]);
  });
});

describe("getStoreStats", () => {
  it("returns an empty list publicly and the starter template for the admin tab when unconfigured", async () => {
    mockedFindUnique.mockResolvedValue(null);

    await expect(getStoreStats(false)).resolves.toEqual([]);
    await expect(getStoreStats(true)).resolves.toHaveLength(DEFAULT_STATS.length);
    expect(DEFAULT_STATS.find((s) => s.id === "stat-1")?.hybrid).toBe(true);
  });

  it("adds the real registered-user count to hybrid counters for the storefront", async () => {
    mockedFindUnique.mockResolvedValue({ statsConfig: CONFIGURED_COUNTERS });
    mockedUserCount.mockResolvedValue(7);

    const stats = await getStoreStats(false);
    expect(stats[0]).toMatchObject({ value: 50007, baseValue: 50000, realCount: 7 });
    expect(stats[1]).toEqual(CONFIGURED_COUNTERS[1]);
  });

  it("returns the isolated base value to the admin tab to prevent compounding", async () => {
    mockedFindUnique.mockResolvedValue({ statsConfig: CONFIGURED_COUNTERS });
    mockedUserCount.mockResolvedValue(7);

    const stats = await getStoreStats(true);
    expect(stats[0]).toMatchObject({ value: 50000, baseValue: 50000, realCount: 7 });
  });

  it("falls back to the value field when baseValue is missing and clamps invalid bases to zero", async () => {
    mockedFindUnique.mockResolvedValue({
      statsConfig: [
        { id: "stat-1", value: 250, hybrid: true, label: "VIP Patrons" },
        { id: "stat-1b", value: "not-a-number", hybrid: true, label: "Broken Base" },
      ],
    });
    mockedUserCount.mockResolvedValue(3);

    const stats = await getStoreStats(false);
    expect(stats[0].value).toBe(253);
    expect(stats[1].value).toBe(3);
  });

  it("parses a stringified statsConfig blob and survives a failing user count", async () => {
    mockedFindUnique.mockResolvedValue({ statsConfig: JSON.stringify(CONFIGURED_COUNTERS) });
    mockedUserCount.mockRejectedValue(new Error("db down"));

    const stats = await getStoreStats(false);
    expect(stats[0]).toMatchObject({ value: 50000, realCount: 0 });
  });
});
