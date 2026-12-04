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
