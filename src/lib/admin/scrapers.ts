import "server-only";

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/db";
import {
  SCRAPER_LEVEL_THRESHOLDS,
  type ScraperLevel,
  canConfirm,
  evidenceCounts,
  scraperLevel,
} from "@/lib/db/types/AntiScraper";

/**
 * Anti-scraper data for the admin panel. The bot writes the records (see `docs/ANTI_SCRAPER.md` in
 * the bot repository); the panel reviews them.
 */

/**
 * `queue`: waiting for a decision — suspected with a high score or reported by a server, or with an
 * open appeal. `appeals`: open appeals only.
 */
export type ScraperFilter = "queue" | "appeals" | "suspected" | "confirmed" | "cleared" | "all";
export type ScraperSort = "score" | "recent";

export const SCRAPER_FILTERS: ScraperFilter[] = [
  "queue",
  "appeals",
  "suspected",
  "confirmed",
  "cleared",
  "all",
];
export const SCRAPER_SORTS: ScraperSort[] = ["score", "recent"];
export const SCRAPER_PAGE_SIZE = 25;

export interface ScraperRow {
  userId: string;
  username: string | null;
  avatarUrl: string | null;
  status: string;
  level: ScraperLevel;
  score: number;
  guildsSeen: number;
  reports: number;
  pendingAppeal: boolean;
  lastSeenAt: string;
}

export interface ScrapersOverview {
  rows: ScraperRow[];
  total: number;
  page: number;
  pages: number;
  counts: Record<"queue" | "appeals" | "suspected" | "confirmed" | "cleared", number>;
}

export function avatarUrl(userId: string, hash: string | null, size = 64): string | null {
  if (!hash) return null;
  const ext = hash.startsWith("a_") ? "gif" : "png";
  return `https://cdn.discordapp.com/avatars/${userId}/${hash}.${ext}?size=${size}`;
}

/** Accounts with an appeal waiting for an answer. */
export const APPEALS_WHERE: Prisma.ScraperAccountWhereInput = {
  appeals: { some: { status: "pending" } },
};

/** Accounts waiting for a decision. Shared by the list and the sidebar badge. */
export const QUEUE_WHERE: Prisma.ScraperAccountWhereInput = {
  OR: [
    {
      status: "suspected",
      OR: [
        { score: { gte: SCRAPER_LEVEL_THRESHOLDS.high } },
        { evidence: { some: { kind: "report" } } },
      ],
    },
    APPEALS_WHERE,
  ],
};

function filterWhere(filter: ScraperFilter): Prisma.ScraperAccountWhereInput {
  switch (filter) {
    case "queue":
      return QUEUE_WHERE;
    case "appeals":
      return APPEALS_WHERE;
    case "all":
      return {};
    default:
      return { status: filter };
  }
}

function searchWhere(search: string): Prisma.ScraperAccountWhereInput {
  if (!search) return {};
  // A Discord id, or a mention pasted as is.
  const id = search.replace(/[<@!>]/g, "");
  if (/^\d{15,22}$/.test(id)) return { userId: id };
  return { username: { contains: search, mode: "insensitive" } };
}

export async function getQueueCount(): Promise<number> {
  return prisma.scraperAccount.count({ where: QUEUE_WHERE });
}

export async function getScrapersOverview(query: {
  filter: ScraperFilter;
  sort: ScraperSort;
  search: string;
  page: number;
  /** Only the accounts of one group. */
  cluster?: string | null;
}): Promise<ScrapersOverview> {
  const where = {
    AND: [
      filterWhere(query.filter),
      searchWhere(query.search),
      query.cluster ? { clusterId: query.cluster } : {},
    ],
  };

  const [total, queue, appeals, suspected, confirmed, cleared] = await Promise.all([
    prisma.scraperAccount.count({ where }),
    prisma.scraperAccount.count({ where: QUEUE_WHERE }),
    prisma.scraperAccount.count({ where: APPEALS_WHERE }),
    prisma.scraperAccount.count({ where: { status: "suspected" } }),
    prisma.scraperAccount.count({ where: { status: "confirmed" } }),
    prisma.scraperAccount.count({ where: { status: "cleared" } }),
  ]);

  const pages = Math.max(1, Math.ceil(total / SCRAPER_PAGE_SIZE));
  const page = Math.min(query.page, pages);

  const accounts = await prisma.scraperAccount.findMany({
    where,
    orderBy:
      query.sort === "score"
        ? [{ score: "desc" }, { lastSeenAt: "desc" }]
        : [{ lastSeenAt: "desc" }, { score: "desc" }],
    skip: (page - 1) * SCRAPER_PAGE_SIZE,
    take: SCRAPER_PAGE_SIZE,
    include: {
      _count: {
        select: {
          evidence: { where: { kind: "report" } },
          appeals: { where: { status: "pending" } },
        },
      },
    },
  });

  return {
    rows: accounts.map((account) => ({
      userId: account.userId,
      username: account.username,
      avatarUrl: avatarUrl(account.userId, account.avatarHash),
      status: account.status,
      level: scraperLevel(account.status, account.score),
      score: account.score,
      guildsSeen: account.guildsSeen,
      reports: account._count.evidence,
      pendingAppeal: account._count.appeals > 0,
      lastSeenAt: account.lastSeenAt.toISOString(),
    })),
    total,
    page,
    pages,
    counts: { queue, appeals, suspected, confirmed, cleared },
  };
}

export interface EvidenceView {
  id: string;
  kind: string;
  weight: number;
  automatic: boolean;
  counts: boolean;
  /** Why it no longer counts. */
  inactiveReason: "expired" | "before_clearing" | null;
  guild: { id: string; name: string } | null;
  /** Servers of a burst. */
  burst: { id: string; name: string }[];
  reason: string | null;
  reporterId: string | null;
  disputed: boolean;
  createdAt: string;
  expiresAt: string | null;
}

export interface ClusterView {
  id: string;
  kind: "avatar" | "cohort";
  /** Server a batch joined. */
  server: string | null;
  count: number;
  /** The other accounts of the group, strongest first (at most 20). */
  members: { userId: string; username: string | null; level: ScraperLevel; score: number }[];
}

const CLUSTER_SHOWN = 20;

async function clusterOf(clusterId: string | null, userId: string): Promise<ClusterView | null> {
  if (!clusterId) return null;
  const [count, members] = await Promise.all([
    prisma.scraperAccount.count({ where: { clusterId } }),
    prisma.scraperAccount.findMany({
      where: { clusterId, userId: { not: userId } },
      orderBy: { score: "desc" },
      take: CLUSTER_SHOWN,
      select: { userId: true, username: true, status: true, score: true },
    }),
  ]);
  if (count < 2) return null;

  const kind = clusterId.startsWith("cohort:") ? "cohort" : "avatar";
  let server: string | null = null;
  if (kind === "cohort") {
    const guildId = clusterId.split(":")[1];
    server =
      (await prisma.guildPresence.findUnique({ where: { id: guildId }, select: { name: true } }))
        ?.name ?? guildId;
  }

  return {
    id: clusterId,
    kind,
    server,
    count,
    members: members.map((member) => ({
      userId: member.userId,
      username: member.username,
      level: scraperLevel(member.status, member.score),
      score: member.score,
    })),
  };
}

export interface ScraperDetail {
  userId: string;
  username: string | null;
  avatarUrl: string | null;
  status: string;
  level: ScraperLevel;
  score: number;
  guildsSeen: number;
  accountCreatedAt: string;
  firstSeenAt: string;
  lastSeenAt: string;
  review: { by: string | null; at: string | null; note: string | null; clearedAt: string | null };
  canConfirm: boolean;
  cluster: ClusterView | null;
  evidence: EvidenceView[];
  appeals: {
    id: string;
    status: string;
    text: string;
    response: string | null;
    handledBy: string | null;
    disputed: number;
    createdAt: string;
    handledAt: string | null;
  }[];
}

export async function getScraperDetail(userId: string): Promise<ScraperDetail | null> {
  const account = await prisma.scraperAccount.findUnique({
    where: { userId },
    include: {
      evidence: { orderBy: { createdAt: "desc" } },
      appeals: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!account) return null;

  const guildIds = new Set<string>();
  for (const item of account.evidence) {
    if (item.guildId) guildIds.add(item.guildId);
    const listed = (item.data as { guilds?: unknown })?.guilds;
    if (Array.isArray(listed))
      for (const id of listed) if (typeof id === "string") guildIds.add(id);
  }
  const presences = await prisma.guildPresence.findMany({
    where: { id: { in: [...guildIds] } },
    select: { id: true, name: true },
  });
  const names = new Map(presences.map((presence) => [presence.id, presence.name]));
  const guild = (id: string) => ({ id, name: names.get(id) ?? id });

  const now = new Date();
  const evidence: EvidenceView[] = account.evidence.map((item) => {
    const counts = evidenceCounts(item, now, account.clearedAt);
    const data = (item.data ?? {}) as { guilds?: unknown; reason?: unknown };
    return {
      id: item.id,
      kind: item.kind,
      weight: item.weight,
      automatic: item.automatic,
      counts,
      inactiveReason: counts
        ? null
        : item.expiresAt && item.expiresAt.getTime() <= now.getTime()
          ? "expired"
          : "before_clearing",
      guild: item.guildId ? guild(item.guildId) : null,
      burst: Array.isArray(data.guilds)
        ? data.guilds.filter((id): id is string => typeof id === "string").map(guild)
        : [],
      reason: typeof data.reason === "string" ? data.reason : null,
      reporterId: item.reporterId,
      disputed: item.disputed,
      createdAt: item.createdAt.toISOString(),
      expiresAt: item.expiresAt?.toISOString() ?? null,
    };
  });

  return {
    userId: account.userId,
    username: account.username,
    avatarUrl: avatarUrl(account.userId, account.avatarHash, 128),
    status: account.status,
    level: scraperLevel(account.status, account.score),
    score: account.score,
    guildsSeen: account.guildsSeen,
    accountCreatedAt: account.accountCreatedAt.toISOString(),
    firstSeenAt: account.firstSeenAt.toISOString(),
    lastSeenAt: account.lastSeenAt.toISOString(),
    review: {
      by: account.reviewedBy,
      at: account.reviewedAt?.toISOString() ?? null,
      note: account.reviewNote,
      clearedAt: account.clearedAt?.toISOString() ?? null,
    },
    canConfirm: canConfirm(account.evidence, now),
    cluster: await clusterOf(account.clusterId, account.userId),
    evidence,
    appeals: account.appeals.map((appeal) => ({
      id: appeal.id,
      status: appeal.status,
      text: appeal.text,
      response: appeal.response,
      handledBy: appeal.handledBy,
      disputed: appeal.evidenceIds.length,
      createdAt: appeal.createdAt.toISOString(),
      handledAt: appeal.handledAt?.toISOString() ?? null,
    })),
  };
}
