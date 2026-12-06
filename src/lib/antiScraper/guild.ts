import "server-only";

import { prisma } from "@/lib/db/db";
import {
  type ScraperEvidenceKind,
  type ScraperLevel,
  evidenceCounts,
  scraperLevel,
} from "@/lib/db/types/AntiScraper";
import { avatarUrl } from "@/lib/admin/scrapers";

export interface GuildSighting {
  userId: string;
  username: string | null;
  avatarUrl: string | null;
  level: ScraperLevel;
  score: number;
  kinds: ScraperEvidenceKind[];
  lastSeenAt: string;
}

const SHOWN = 50;

/**
 * Accounts with evidence from this server (its own, or a burst it was part of), at "under watch"
 * and above. Other servers are never named: only the kinds of evidence are shown.
 */
export async function getGuildSightings(guildId: string): Promise<GuildSighting[]> {
  const seen = await prisma.scraperEvidence.findMany({
    where: { OR: [{ guildId }, { data: { path: ["guilds"], array_contains: [guildId] } }] },
    select: { userId: true },
    distinct: ["userId"],
    take: 1000,
  });
  if (seen.length === 0) return [];

  const accounts = await prisma.scraperAccount.findMany({
    where: { userId: { in: seen.map((item) => item.userId) } },
    include: { evidence: true },
  });

  const now = new Date();
  return accounts
    .map((account) => {
      const counting = account.evidence
        .filter((item) => evidenceCounts(item, now, account.clearedAt))
        .sort((a, b) => b.weight - a.weight);
      return {
        userId: account.userId,
        username: account.username,
        avatarUrl: avatarUrl(account.userId, account.avatarHash),
        level: scraperLevel(account.status, account.score),
        score: account.score,
        kinds: [...new Set(counting.map((item) => item.kind as ScraperEvidenceKind))],
        lastSeenAt: account.lastSeenAt.toISOString(),
      };
    })
    .filter((row) => row.level === "watch" || row.level === "high" || row.level === "confirmed")
    .sort(
      (a, b) =>
        Number(b.level === "confirmed") - Number(a.level === "confirmed") || b.score - a.score,
    )
    .slice(0, SHOWN);
}

export interface TrapView {
  channelId: string;
  createdAt: string;
  beacon: {
    hits30: number;
    last: { at: string; browser: string | null; from: string | null }[];
  } | null;
}

/** Short browser name from a user agent, enough to tell a person from a crawler. */
export function browserName(userAgent: string | null): string | null {
  if (!userAgent) return null;
  const known = [
    /(bot|crawler|spider|curl|wget|python|go-http|axios|node-fetch|java)[\w./-]*/i,
    /(Edg|OPR|Firefox|Chrome|Safari)\/[\d.]+/,
  ];
  for (const pattern of known) {
    const match = userAgent.match(pattern);
    if (match) return match[0].slice(0, 40);
  }
  return userAgent.slice(0, 40);
}

/** The trap of a server and the visits of its beacon. */
export async function getTrap(
  honeypot: { channel_id: string; beacon: string | null; created_at: string } | null,
): Promise<TrapView | null> {
  if (!honeypot) return null;
  if (!honeypot.beacon)
    return { channelId: honeypot.channel_id, createdAt: honeypot.created_at, beacon: null };

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [hits30, last] = await Promise.all([
    prisma.scraperBeaconHit.count({
      where: { beaconId: honeypot.beacon, createdAt: { gte: since } },
    }),
    prisma.scraperBeaconHit.findMany({
      where: { beaconId: honeypot.beacon },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  return {
    channelId: honeypot.channel_id,
    createdAt: honeypot.created_at,
    beacon: {
      hits30,
      last: last.map((hit) => ({
        at: hit.createdAt.toISOString(),
        browser: browserName(hit.userAgent),
        from: hit.referer,
      })),
    },
  };
}
