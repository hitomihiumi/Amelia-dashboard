import "server-only";

import { prisma } from "@/lib/db/db";
import {
  SCRAPER_LEVEL_THRESHOLDS,
  evidenceCounts,
  guildsOf,
  scoreOf,
} from "@/lib/db/types/AntiScraper";

const CHUNK = 500;

/** Accounts per import. */
export const IMPORT_MAX = 5000;

/** Discord snowflake to the moment the account was created. */
export function snowflakeDate(id: string): Date {
  return new Date(Number((BigInt(id) >> BigInt(22)) + BigInt(1420070400000)));
}

/**
 * Recount score, status and servers of accounts after their evidence changed outside the bot, the
 * same way the bot does (`recompute` in its AntiScraperService).
 */
export async function recountAccounts(userIds: string[]): Promise<void> {
  const now = new Date();
  for (let i = 0; i < userIds.length; i += CHUNK) {
    const accounts = await prisma.scraperAccount.findMany({
      where: { userId: { in: userIds.slice(i, i + CHUNK) } },
      include: { evidence: true },
    });

    for (const account of accounts) {
      const score = scoreOf(account.evidence, now, account.clearedAt);
      const status =
        account.status === "cleared" && score >= SCRAPER_LEVEL_THRESHOLDS.watch
          ? "suspected"
          : account.status;
      const guildsSeen = guildsOf(
        account.evidence.filter((item) => evidenceCounts(item, now, account.clearedAt)),
      ).size;
      if (score === account.score && status === account.status && guildsSeen === account.guildsSeen)
        continue;

      await prisma.scraperAccount.update({
        where: { userId: account.userId },
        data: { score, status, guildsSeen },
      });
    }
  }
}
