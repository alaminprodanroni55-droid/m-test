// __tests__/unit/rateLimit.test.ts
// Unit tests for the rate limiting core: the process-local fallback limiter,
// the 429 response builder, and the Redis-backed path selected when Upstash
// environment variables are present (with fallback on Redis failure).

const mockLimitFn = jest.fn();

jest.mock("@upstash/redis", () => ({
  Redis: jest.fn().mockImplementation(() => ({ upstash: "mock" })),
}));

jest.mock("@upstash/ratelimit", () => ({
  Ratelimit: Object.assign(
    jest.fn().mockImplementation(() => ({ limit: mockLimitFn })),
    { slidingWindow: jest.fn(() => ({})) },
  ),
}));

// next/server pulls in the web `Request` global which the jsdom test
// environment does not provide, so it is replaced with a minimal stub.
jest.mock("next/server", () => {
  const jsonResponse = (body: unknown, init?: { status?: number; headers?: Record<string, string> }) => ({
    status: init?.status ?? 200,
    headers: {
      store: Object.fromEntries(Object.entries(init?.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v])),
      get(this: { store: Record<string, string> }, key: string) {
        return this.store[key.toLowerCase()] ?? null;
      },
    },
    body,
  });
  return {
    NextRequest: class StubNextRequest {},
    NextResponse: { json: jsonResponse },
  };
});

import type { NextRequest } from "next/server";
import { inMemoryRateLimit, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

function makeRequest(ip: string) {
  return {
    ip: undefined,
    headers: { get: (key: string) => (key.toLowerCase() === "x-forwarded-for" ? ip : null) },
  } as unknown as NextRequest;
}

describe("in-memory fallback limiter", () => {
  const base = Date.now();

  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(base);
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  it("allows requests up to the limit with decremented remaining", async () => {
    const id = "test-allow:1.1.1.1";
    const first = await inMemoryRateLimit(id, 3, 60);
    const second = await inMemoryRateLimit(id, 3, 60);
    const third = await inMemoryRateLimit(id, 3, 60);

    expect(first).toMatchObject({ success: true, limit: 3, remaining: 2 });
    expect(second).toMatchObject({ success: true, remaining: 1 });
    expect(third).toMatchObject({ success: true, remaining: 0 });
    expect(first.reset.getTime()).toBeGreaterThan(base);
  });

  it("blocks the request after the limit is exhausted", async () => {
    const id = "test-block:2.2.2.2";
    await inMemoryRateLimit(id, 2, 60);
    await inMemoryRateLimit(id, 2, 60);
    const blocked = await inMemoryRateLimit(id, 2, 60);

    expect(blocked).toMatchObject({ success: false, remaining: 0 });
  });

  it("restores allowance once the window elapses", async () => {
    const id = "test-window:3.3.3.3";
    await inMemoryRateLimit(id, 1, 60);
    expect(await inMemoryRateLimit(id, 1, 60)).toMatchObject({ success: false });

    jest.setSystemTime(base + 61_000);
    const refreshed = await inMemoryRateLimit(id, 1, 60);
    expect(refreshed).toMatchObject({ success: true, remaining: 0 });
    expect(refreshed.reset.getTime()).toBe(base + 121_000);
  });

  it("isolates counters per identifier", async () => {
    await inMemoryRateLimit("test-iso:a", 1, 60);
    const other = await inMemoryRateLimit("test-iso:b", 1, 60);

    expect(other).toMatchObject({ success: true, remaining: 0 });
  });
});

describe("429 response builder", () => {
  it("returns null for successful evaluations", () => {
    const result = { success: true, limit: 5, remaining: 4, reset: new Date() };
    expect(rateLimitResponse(result)).toBeNull();
  });

  it("returns a 429 JSON response with rate-limit headers when blocked", () => {
    const reset = new Date("2026-01-01T00:00:00.000Z");
    const response = rateLimitResponse({ success: false, limit: 5, remaining: 0, reset });
    expect(response).not.toBeNull();

    expect(response!.status).toBe(429);
    expect(response!.headers.get("X-RateLimit-Limit")).toBe("5");
    expect(response!.headers.get("X-RateLimit-Remaining")).toBe("0");
    expect(response!.headers.get("X-RateLimit-Reset")).toBe("2026-01-01T00:00:00.000Z");
  });
});

describe("rateLimit dispatcher", () => {
  const base = Date.now();

  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(base);
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  it("uses the in-memory fallback when Upstash is unconfigured", async () => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;

    const ip = `9.9.9.${Math.floor(Math.random() * 250) + 1}`;
    const result = await rateLimit(makeRequest(ip), "checkout");

    expect(result).toMatchObject({ success: true, limit: 10, remaining: 9 });
  });

  describe("when Upstash is configured", () => {
    beforeAll(() => {
      process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
      process.env.UPSTASH_REDIS_REST_TOKEN = "test-token-not-real";
    });

    afterAll(() => {
      delete process.env.UPSTASH_REDIS_REST_URL;
      delete process.env.UPSTASH_REDIS_REST_TOKEN;
    });

    it("evaluates limits through the Redis-backed limiter", async () => {
      const resetAt = base + 30_000;
      mockLimitFn.mockResolvedValueOnce({ success: false, remaining: 0, reset: resetAt });

      const result = await rateLimit(makeRequest("8.8.8.8"), "login");

      expect(result).toMatchObject({ success: false, limit: 5, remaining: 0 });
      expect(result.reset.getTime()).toBe(resetAt);
      expect(mockLimitFn).toHaveBeenCalledWith("login:8.8.8.8");
    });

    it("falls back to the in-memory limiter when Redis calls fail", async () => {
      mockLimitFn.mockRejectedValueOnce(new Error("Connection refused"));

      const ip = `7.7.7.${Math.floor(Math.random() * 250) + 1}`;
      const result = await rateLimit(makeRequest(ip), "form");

      expect(result).toMatchObject({ success: true, limit: 5 });
    });
  });
});
