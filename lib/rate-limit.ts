// lib/rate-limit.ts
// Provides rate limiting functionality for API routes using Upstash Redis
// with an automatic in-memory fallback. Used to protect sensitive endpoints
// such as login and checkout from brute force attacks. Redis-backed counters
// are persisted across serverless invocations and instances, so limits hold
// on multi-instance deployments; the in-memory limiter keeps local
// development and degraded scenarios working.

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import type { NextRequest} from "next/server";
import { NextResponse } from "next/server";

// Configuration thresholds for different rate-limited operations.
const RATE_LIMIT_CONFIG = {
  login: { limit: 5, window: 60 },      // 5 login attempts per 60 seconds
  loginEmail: { limit: 10, window: 900 }, // 10 attempts per account per 15 minutes
  passwordReset: { limit: 3, window: 900 }, // 3 reset emails per IP per 15 minutes
  checkout: { limit: 10, window: 60 },  // 10 order submissions per 60 seconds
  upload: { limit: 10, window: 60 },    // 10 public uploads per 60 seconds
  form: { limit: 5, window: 60 },       // 5 public form submissions per 60 seconds
} as const;

export type RateLimitType = keyof typeof RATE_LIMIT_CONFIG;

// Upstash Redis client is created lazily so that importing this module never
// performs work and tests can control the environment before first use. The
// environment is re-checked until a client exists, so attaching a Redis
// instance never requires a restart.
let redisClient: Redis | null = null;

function getRedisClient(): Redis | null {
  if (redisClient) {
    return redisClient;
  }

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    redisClient = new Redis({ url, token });
  }
  return redisClient;
}

// One limiter per operation type, constructed once and reused for every
// request. Each type gets its own key prefix so windows never collide.
const rateLimiterCache = new Map<RateLimitType, Ratelimit>();

function getRateLimiter(type: RateLimitType): Ratelimit | null {
  const redis = getRedisClient();
  if (!redis) {
    return null;
  }

  let limiter = rateLimiterCache.get(type);
  if (!limiter) {
    const config = RATE_LIMIT_CONFIG[type];
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(config.limit, `${config.window} s`),
      prefix: `maison_rl:${type}`,
      analytics: true,
    });
    rateLimiterCache.set(type, limiter);
  }
  return limiter;
}

// In-memory fallback used when Upstash is not configured or temporarily unreachable.
const memoryStore = new Map<string, { count: number; resetAt: number }>();

// Hard cap so a flood of unique attacker IPs can never grow the process
// heap without bound. Expired records are pruned continuously; when the
// store still exceeds the cap the oldest records are dropped.
const MEMORY_STORE_MAX_ENTRIES = 10_000;

function pruneExpiredMemoryRecords(now: number) {
  for (const [key, record] of memoryStore) {
    if (now > record.resetAt) {
      memoryStore.delete(key);
    }
  }
  while (memoryStore.size > MEMORY_STORE_MAX_ENTRIES) {
    const oldestKey = memoryStore.keys().next().value;
    if (oldestKey === undefined) {
      break;
    }
    memoryStore.delete(oldestKey);
  }
}

/**
 * Fixed-window limiter backed by the process-local store. Exported for unit
 * testing; in production it only runs as the fallback when Redis is
 * unconfigured or unreachable.
 */
export async function inMemoryRateLimit(identifier: string, limit: number, windowSeconds: number) {
  const now = Date.now();
  pruneExpiredMemoryRecords(now);

  const windowMs = windowSeconds * 1000;
  const record = memoryStore.get(identifier);

  if (!record || now > record.resetAt) {
    memoryStore.set(identifier, { count: 1, resetAt: now + windowMs });
    return { success: true, limit, remaining: limit - 1, reset: new Date(now + windowMs) };
  }

  if (record.count >= limit) {
    return {
      success: false,
      limit,
      remaining: 0,
      reset: new Date(record.resetAt),
    };
  }

  record.count += 1;
  return { success: true, limit, remaining: limit - record.count, reset: new Date(record.resetAt) };
}

/**
 * Evaluates request rate limits using Redis-persisted counters, with an
 * automatic in-memory fallback if Redis is not configured or if the Redis
 * call fails. This function is designed to never throw — callers can always
 * trust it to return a usable result.
 */
export async function rateLimit(
  request: NextRequest,
  type: RateLimitType
): Promise<{ success: boolean; limit: number; remaining: number; reset: Date }> {
  const config = RATE_LIMIT_CONFIG[type];
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  const identifier = `${type}:${ip}`;

  const limiter = getRateLimiter(type);
  if (limiter) {
    try {
      const result = await limiter.limit(identifier);
      return {
        success: result.success,
        limit: config.limit,
        remaining: result.remaining,
        reset: new Date(result.reset),
      };
    } catch (error) {
      // Redis unreachable — fail over to the in-memory limiter.
      console.error("Upstash rate limiter error, falling back to in-memory limiter:", error);
      return inMemoryRateLimit(identifier, config.limit, config.window);
    }
  }

  return inMemoryRateLimit(identifier, config.limit, config.window);
}

/**
 * Returns an HTTP 429 response with rate limit headers when the limit is exceeded.
 * Returns null if the request is allowed to proceed.
 */
export function rateLimitResponse(result: { success: boolean; limit: number; remaining: number; reset: Date }) {
  if (result.success) {
    return null;
  }

  return NextResponse.json(
    {
      error: "Too many requests. Please try again later.",
      limit: result.limit,
      remaining: result.remaining,
      reset: result.reset.toISOString(),
    },
    {
      status: 429,
      headers: {
        "X-RateLimit-Limit": result.limit.toString(),
        "X-RateLimit-Remaining": result.remaining.toString(),
        "X-RateLimit-Reset": result.reset.toISOString(),
      },
    }
  );
}

/**
 * Rate-limits an arbitrary identifier (e.g. an account email) rather than a
 * request IP. Used by the credentials login provider so a distributed attack
 * that rotates IPs cannot brute-force a single account: the middleware caps
 * per-IP attempts while this caps per-account attempts. Shares the same
 * Redis-backed limiter with an in-memory fallback, and never throws.
 */
export async function rateLimitByIdentifier(
  type: RateLimitType,
  identifier: string
): Promise<{ success: boolean; limit: number; remaining: number; reset: Date }> {
  const config = RATE_LIMIT_CONFIG[type];
  const key = `${type}:${identifier}`;

  const limiter = getRateLimiter(type);
  if (limiter) {
    try {
      const result = await limiter.limit(key);
      return {
        success: result.success,
        limit: config.limit,
        remaining: result.remaining,
        reset: new Date(result.reset),
      };
    } catch (error) {
      console.error("Upstash rate limiter error, falling back to in-memory limiter:", error);
      return inMemoryRateLimit(key, config.limit, config.window);
    }
  }

  return inMemoryRateLimit(key, config.limit, config.window);
}
