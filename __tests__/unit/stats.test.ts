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
import { DEFAULT_STATS, getStoreStats, isHybridStat, parseStatsConfig } from "@/lib/stats";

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
