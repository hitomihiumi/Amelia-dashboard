import "server-only";

import { headers } from "next/headers";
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

/** The caller's address as the proxy reports it, for limiting anonymous visitors. */
export async function clientAddress(): Promise<string> {
  const list = await headers();
  const forwarded = list.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || list.get("x-real-ip") || "unknown";
}

/** Lookups allowed per window: anonymous visitors by address, signed-in people by account. */
export const LOOKUP_LIMITS = {
  anonymous: { limit: 20, window: 600 },
  signedIn: { limit: 60, window: 600 },
};

export async function allowLookup(userId: string | null): Promise<boolean> {
  if (userId) {
    const { limit, window } = LOOKUP_LIMITS.signedIn;
    return rateLimit(`scrapers:user:${userId}`, limit, window);
  }
  const { limit, window } = LOOKUP_LIMITS.anonymous;
  return rateLimit(`scrapers:ip:${await clientAddress()}`, limit, window);
}
