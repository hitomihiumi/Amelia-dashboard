import "server-only";

import { createHash } from "node:crypto";
import { RedisService } from "@/lib/db/redis";
import type { DiscordPartialGuild } from "@/types/discord";

/** Redis only saves a request to Discord here, so a slow one must not hold the page up. */
const REDIS_WAIT_MS = 1_000;

/** The token itself never gets into Redis. */
const keyOf = (accessToken: string) =>
  `discord:guilds:${createHash("sha256").update(accessToken).digest("hex")}`;

async function inTime<T>(work: () => Promise<T>): Promise<T | null> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      work(),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), REDIS_WAIT_MS);
      }),
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Server lists shared by every instance of the site. Discord answers about one such request a second
 * per person, and on Vercel the requests of one page view land on several instances, each with an
 * empty memory of its own.
 */
export async function readGuildList(accessToken: string): Promise<DiscordPartialGuild[] | null> {
  const raw = await inTime(() => RedisService.getClient().get(keyOf(accessToken)));
  return raw ? (JSON.parse(raw) as DiscordPartialGuild[]) : null;
}

export async function storeGuildList(
  accessToken: string,
  guilds: DiscordPartialGuild[],
  ttlMs: number,
): Promise<void> {
  // Only what the site reads: the lists of people on many servers are long.
  const slim = guilds.map(({ id, name, icon, owner, permissions }) => ({
    id,
    name,
    icon,
    owner,
    permissions,
  }));
  await inTime(() =>
    RedisService.getClient().set(keyOf(accessToken), JSON.stringify(slim), "PX", ttlMs),
  );
}
