import "server-only";

import { RedisService } from "@/lib/db/redis";

/**
 * Fixed-window rate limit in Redis. Fails open: a Redis outage must not take the page down.
 * Returns whether the call is allowed.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  try {
    const redis = RedisService.getClient();
    const fullKey = `ratelimit:${key}`;
    const count = await redis.incr(fullKey);
    if (count === 1) await redis.expire(fullKey, windowSeconds);
    return count <= limit;
  } catch (error) {
    console.error("[RateLimit] Redis unavailable, letting the request through:", error);
    return true;
  }
}

/** Checks a signed-in person may run per window. */
export const LOOKUP_LIMIT = { limit: 60, window: 600 };

export async function allowLookup(userId: string): Promise<boolean> {
  return rateLimit(`scrapers:user:${userId}`, LOOKUP_LIMIT.limit, LOOKUP_LIMIT.window);
}

/** Pictures one person may upload per window: each one is decoded, scaled and stored. */
export const UPLOAD_LIMIT = { limit: 40, window: 600 };

export async function allowUpload(userId: string): Promise<boolean> {
  return rateLimit(`upload:user:${userId}`, UPLOAD_LIMIT.limit, UPLOAD_LIMIT.window);
}
