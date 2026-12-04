import "server-only";

import { prisma } from "@/lib/db/db";
import {
  type ScraperEvidenceKind,
  type ScraperLevel,
  evidenceCounts,
  isSupporting,
  scraperLevel,
} from "@/lib/db/types/AntiScraper";
import { avatarUrl } from "@/lib/admin/scrapers";

/**
 * What the website shows about accounts outside the admin panel (the check page is for signed-in
 * people only).
 *
 * Only three answers exist: no record, under suspicion (no details: suspicion is not proof),
 * and confirmed (with the kinds of evidence). Weak records and cleared accounts read as "no record".
 * The owner of an account sees more on their standing page.
 */
export type PublicStatus = "none" | "suspected" | "confirmed";

export interface PublicAccount {
  userId: string;
  status: PublicStatus;
  /** Only for signed-in people, so the database is harder to scrape itself. */
  username: string | null;
  avatarUrl: string | null;
  /** Confirmed accounts only. */
  kinds: ScraperEvidenceKind[];
  guildsSeen: number | null;
  confirmedAt: string | null;
}

export const SNOWFLAKE = /^\d{15,22}$/;

/** A Discord id, or a mention pasted as is; `null` for anything else. */
export function parseUserId(query: string): string | null {
  const id = query.trim().replace(/^<@!?/, "").replace(/>$/, "");
  return SNOWFLAKE.test(id) ? id : null;
}

function publicStatus(level: ScraperLevel): PublicStatus {
  if (level === "confirmed") return "confirmed";
  if (level === "watch" || level === "high") return "suspected";
  return "none";
}

type AccountRow = Awaited<ReturnType<typeof loadAccount>>;

function loadAccount(userId: string) {
  return prisma.scraperAccount.findUnique({ where: { userId }, include: { evidence: true } });
}

function toPublic(userId: string, account: AccountRow, signedIn: boolean): PublicAccount {
  const level = account ? scraperLevel(account.status, account.score) : "clear";
  const status = publicStatus(level);
  const now = new Date();

  const kinds =
    account && status === "confirmed"
      ? [
          ...new Set(
            account.evidence
              .filter(
                (item) => evidenceCounts(item, now, account.clearedAt) && !isSupporting(item.kind),
              )
              .sort((a, b) => b.weight - a.weight)
              .map((item) => item.kind as ScraperEvidenceKind),
          ),
        ]
      : [];

  const named = signedIn && account && status !== "none";
  return {
    userId,
    status,
    username: named ? account.username : null,
    avatarUrl: named ? avatarUrl(account.userId, account.avatarHash, 128) : null,
    kinds,
    guildsSeen: status === "confirmed" && account ? account.guildsSeen : null,
    confirmedAt:
      status === "confirmed" && account?.reviewedAt ? account.reviewedAt.toISOString() : null,
  };
}

export async function lookupAccount(userId: string, signedIn: boolean): Promise<PublicAccount> {
  return toPublic(userId, await loadAccount(userId), signedIn);
}

/** Username search, for signed-in people, among confirmed accounts only. */
export async function searchConfirmed(query: string, limit = 10): Promise<PublicAccount[]> {
  const text = query.trim();
  if (text.length < 2) return [];

  const accounts = await prisma.scraperAccount.findMany({
    where: { status: "confirmed", username: { contains: text, mode: "insensitive" } },
    include: { evidence: true },
    orderBy: { lastSeenAt: "desc" },
    take: limit,
  });
  return accounts.map((account) => toPublic(account.userId, account, true));
}

/** Appeals open again this long after a rejection. */
export const APPEAL_COOLDOWN_DAYS = 30;
export const APPEAL_TEXT = { min: 20, max: 2000 };

export type AppealBlock = "level" | "pending" | "cooldown" | null;

export interface StandingView {
  level: ScraperLevel;
  reviewedAt: string | null;
  clearedAt: string | null;
  evidence: {
    id: string;
    kind: ScraperEvidenceKind;
    createdAt: string;
    expiresAt: string | null;
    disputed: boolean;
  }[];
  appeals: {
    id: string;
    status: string;
    text: string;
    response: string | null;
    createdAt: string;
    handledAt: string | null;
  }[];
  appealBlock: AppealBlock;
  cooldownUntil: string | null;
}

/** Levels at which the owner may appeal. */
const APPEALABLE: ScraperLevel[] = ["watch", "high", "confirmed"];

/** The owner's own view of their account. */
export async function getStanding(userId: string): Promise<StandingView> {
  const account = await prisma.scraperAccount.findUnique({
    where: { userId },
    include: {
      evidence: { orderBy: { createdAt: "desc" } },
      appeals: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });

  if (!account) {
    return {
      level: "clear",
      reviewedAt: null,
      clearedAt: null,
      evidence: [],
      appeals: [],
      appealBlock: "level",
      cooldownUntil: null,
    };
  }

  const now = new Date();
  const level = scraperLevel(account.status, account.score);
  // A record below the first level changes nothing for the owner and stays out of sight.
  const visible = APPEALABLE.includes(level);

  const cooldown = account.appeals
    .map((appeal) => appeal.cooldownUntil)
    .filter((date): date is Date => Boolean(date && date > now))
    .sort((a, b) => b.getTime() - a.getTime())[0];

  const appealBlock: AppealBlock = !visible
    ? "level"
    : account.appeals.some((appeal) => appeal.status === "pending")
      ? "pending"
      : cooldown
        ? "cooldown"
        : null;

  return {
    level,
    reviewedAt: account.reviewedAt?.toISOString() ?? null,
    clearedAt: account.clearedAt?.toISOString() ?? null,
    evidence: visible
      ? account.evidence
          .filter((item) => evidenceCounts(item, now, account.clearedAt))
          .map((item) => ({
            id: item.id,
            kind: item.kind as ScraperEvidenceKind,
            createdAt: item.createdAt.toISOString(),
            expiresAt: item.expiresAt?.toISOString() ?? null,
            disputed: item.disputed,
          }))
      : [],
    appeals: account.appeals.map((appeal) => ({
      id: appeal.id,
      status: appeal.status,
      text: appeal.text,
      response: appeal.response,
      createdAt: appeal.createdAt.toISOString(),
      handledAt: appeal.handledAt?.toISOString() ?? null,
    })),
    appealBlock,
    cooldownUntil: cooldown?.toISOString() ?? null,
  };
}

/** Just the level, for the card on the profile overview. */
export async function getStandingLevel(userId: string): Promise<ScraperLevel> {
  const account = await prisma.scraperAccount.findUnique({
    where: { userId },
    select: { status: true, score: true },
  });
  return account ? scraperLevel(account.status, account.score) : "clear";
}
