import "server-only";

import {
  type DailyPoint,
  type ServerTotals,
  dayStart,
  fillDays,
  sumTotals,
} from "@/lib/admin/servers";
import { prisma } from "@/lib/db/db";
import { type MemberIdentity, getMemberIdentities } from "@/lib/discord/members";

/** Periods a server administrator can choose, in days. */
export const PERIODS = [7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];

/** The bot deletes daily counters older than this (`handlers/guildStats.ts`). */
const RETENTION_DAYS = 90;

const TOP_MEMBERS = 5;

export function parsePeriod(value: string | string[] | undefined): Period {
  const days = Number(Array.isArray(value) ? value[0] : value);
  return PERIODS.find((period) => period === days) ?? 30;
}

export interface TopMember {
  userId: string;
  value: number;
  identity: MemberIdentity | null;
}

export interface GuildStatistics {
  memberCount: number;
  daily: DailyPoint[];
  totals: ServerTotals;
  /** The period before this one; `null` when it was not recorded in full. */
  previous: (ServerTotals & { cases: number }) | null;
  cases: number;
  casesByType: { type: string; count: number }[];
  topCommands: { name: string; count: number }[];
  /** Members who are still on the server. */
  members: { tracked: number; coins: number; voiceTime: number; averageLevel: number };
  topXp: TopMember[];
  topVoice: TopMember[];
}

/** `null` while the bot has recorded nothing about the server. */
export async function getGuildStatistics(
  guildId: string,
  days: Period,
): Promise<GuildStatistics | null> {
  const since = dayStart(days - 1);
  const previousSince = dayStart(days * 2 - 1);
  const where = { guildId, leftAt: null };

  const [presence, stats, commands, caseGroups, previousCases, members, xpRows, voiceRows] =
    await Promise.all([
      prisma.guildPresence.findUnique({ where: { id: guildId } }),
      prisma.guildStat.findMany({ where: { guildId, day: { gte: previousSince } } }),
      prisma.commandStat.groupBy({
        by: ["name"],
        where: { guildId, day: { gte: since } },
        _sum: { count: true },
        orderBy: { _sum: { count: "desc" } },
        take: 10,
      }),
      prisma.moderationCase.groupBy({
        by: ["type"],
        where: { guildId, createdAt: { gte: since } },
        _count: { _all: true },
      }),
      prisma.moderationCase.count({
        where: { guildId, createdAt: { gte: previousSince, lt: since } },
      }),
      prisma.user.aggregate({
        where,
        _count: { _all: true },
        _sum: { wallet: true, bank: true, voiceTime: true },
        _avg: { level: true },
      }),
      prisma.user.findMany({
        where: { ...where, totalXp: { gt: 0 } },
        orderBy: { totalXp: "desc" },
        take: TOP_MEMBERS,
        select: { userId: true, totalXp: true },
      }),
      prisma.user.findMany({
        where: { ...where, voiceTime: { gt: 0 } },
        orderBy: { voiceTime: "desc" },
        take: TOP_MEMBERS,
        select: { userId: true, voiceTime: true },
      }),
    ]);

  if (!presence) return null;

  const daily = fillDays(
    stats.filter((row) => row.day >= since),
    days,
  );

  const comparable =
    days * 2 <= RETENTION_DAYS && !!presence.joinedAt && presence.joinedAt <= previousSince;

  const identities = await getMemberIdentities(
    guildId,
    [...xpRows, ...voiceRows].map((row) => row.userId),
  );
  const top = (userId: string, value: number): TopMember => ({
    userId,
    value,
    identity: identities.get(userId) ?? null,
  });

  const casesByType = caseGroups.map((group) => ({ type: group.type, count: group._count._all }));

  return {
    memberCount: presence.memberCount,
    daily,
    totals: sumTotals(daily),
    previous: comparable
      ? { ...sumTotals(fillDays(stats, days * 2).slice(0, days)), cases: previousCases }
      : null,
    cases: casesByType.reduce((total, item) => total + item.count, 0),
    casesByType,
    topCommands: commands.map((row) => ({ name: row.name, count: row._sum.count ?? 0 })),
    members: {
      tracked: members._count._all,
      coins: (members._sum.wallet ?? 0) + (members._sum.bank ?? 0),
      voiceTime: members._sum.voiceTime ?? 0,
      averageLevel: members._avg.level ?? 0,
    },
    topXp: xpRows.map((row) => top(row.userId, row.totalXp)),
    topVoice: voiceRows.map((row) => top(row.userId, row.voiceTime)),
  };
}
