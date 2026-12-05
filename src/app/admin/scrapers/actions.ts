"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/db";
import { requireSiteAdmin } from "@/lib/admin/access";
import { canConfirm, evidenceCounts, guildsOf, scoreOf } from "@/lib/db/types/AntiScraper";
import { getT } from "@/i18n/server";

export type ScraperActionResult = { ok: true } | { ok: false; error: string };

export type ScraperDecision = "confirm" | "clear" | "reopen";

const DECISIONS: ScraperDecision[] = ["confirm", "clear", "reopen"];
const NOTE_MAX = 500;

function revalidate(userId: string) {
  revalidatePath("/admin/scrapers");
  revalidatePath(`/admin/scrapers/${userId}`);
}

/**
 * The decision of a site administrator on an account:
 * - `confirm` needs at least one strong signal the bot saw itself (reports alone are not enough);
 * - `clear` drops every piece of evidence seen so far from the score: only what the bot sees
 *   later counts, and the account goes back to review once that reaches the "under watch" level;
 * - `reopen` puts a confirmed or cleared account back in review, with all its evidence.
 */
export async function reviewScraper(input: {
  userId: string;
  decision: ScraperDecision;
  note?: string;
}): Promise<ScraperActionResult> {
  const t = await getT();
  try {
    const gate = await requireSiteAdmin();
    if (!gate.ok) return gate;

    const userId = String(input?.userId ?? "");
    const decision = input?.decision;
    const note = String(input?.note ?? "").trim();

    if (!DECISIONS.includes(decision))
      return { ok: false, error: t("adminScrapers.errors.unknownDecision") };
    if (note.length > NOTE_MAX) return { ok: false, error: t("adminScrapers.errors.noteLength") };
    if (decision === "clear" && !note)
      return { ok: false, error: t("adminScrapers.errors.noteRequired") };

    const account = await prisma.scraperAccount.findUnique({
      where: { userId },
      include: { evidence: true },
    });
    if (!account) return { ok: false, error: t("adminScrapers.errors.notFound") };

    const now = new Date();
    const review = { reviewedBy: gate.admin.id, reviewedAt: now, reviewNote: note || null };

    if (decision === "confirm") {
      if (!canConfirm(account.evidence, now)) {
        return { ok: false, error: t("adminScrapers.errors.needsAutomatic") };
      }
      await prisma.scraperAccount.update({
        where: { userId },
        data: { ...review, status: "confirmed" },
      });
    } else {
      const clearedAt = decision === "clear" ? now : null;
      const counting = account.evidence.filter((item) => evidenceCounts(item, now, clearedAt));
      await prisma.scraperAccount.update({
        where: { userId },
        data: {
          ...review,
          status: decision === "clear" ? "cleared" : "suspected",
          clearedAt,
          score: scoreOf(account.evidence, now, clearedAt),
          guildsSeen: guildsOf(counting).size,
          // Back in review: a new confirmation is announced to the owner again.
          ...(decision === "reopen" ? { notifiedStatus: null } : {}),
        },
      });
    }

    revalidate(userId);
    return { ok: true };
  } catch (error) {
    console.error("[Admin Scrapers] Review failed:", error);
    return { ok: false, error: t("adminScrapers.errors.saveFailed") };
  }
}

/** Forget an account and everything about it (evidence, appeals). */
export async function deleteScraper(input: { userId: string }): Promise<ScraperActionResult> {
  const t = await getT();
  try {
    const gate = await requireSiteAdmin();
    if (!gate.ok) return gate;

    const userId = String(input?.userId ?? "");
    const deleted = await prisma.scraperAccount.deleteMany({ where: { userId } });
    if (deleted.count === 0) return { ok: false, error: t("adminScrapers.errors.notFound") };

    revalidate(userId);
    return { ok: true };
  } catch (error) {
    console.error("[Admin Scrapers] Delete failed:", error);
    return { ok: false, error: t("adminScrapers.errors.saveFailed") };
  }
}

const RESPONSE_MAX = 1000;
const APPEAL_COOLDOWN_DAYS = 30;

/**
 * Answer an appeal. Approving clears the account (all evidence seen so far stops counting, like
 * `clear`); rejecting needs an answer and closes appeals for 30 days. The bot tells the owner by
 * direct message, the standing page shows the answer.
 */
export async function answerScraperAppeal(input: {
  appealId: string;
  approve: boolean;
  response?: string;
}): Promise<ScraperActionResult> {
  const t = await getT();
  try {
    const gate = await requireSiteAdmin();
    if (!gate.ok) return gate;

    const response = String(input?.response ?? "").trim();
    if (response.length > RESPONSE_MAX) {
      return { ok: false, error: t("adminScrapers.errors.responseLength") };
    }
    if (!input?.approve && !response) {
      return { ok: false, error: t("adminScrapers.errors.responseRequired") };
    }

    const appeal = await prisma.scraperAppeal.findUnique({
      where: { id: String(input?.appealId ?? "") },
      include: { account: { include: { evidence: true } } },
    });
    if (!appeal) return { ok: false, error: t("adminScrapers.errors.notFound") };
    if (appeal.status !== "pending") {
      return { ok: false, error: t("adminScrapers.errors.appealNotPending") };
    }

    const now = new Date();
    const handled = { response: response || null, handledBy: gate.admin.id, handledAt: now };

    if (input.approve) {
      await prisma.$transaction([
        prisma.scraperAppeal.update({
          where: { id: appeal.id },
          data: { ...handled, status: "approved" },
        }),
        prisma.scraperAccount.update({
          where: { userId: appeal.userId },
          data: {
            status: "cleared",
            clearedAt: now,
            score: scoreOf(appeal.account.evidence, now, now),
            guildsSeen: 0,
            reviewedBy: gate.admin.id,
            reviewedAt: now,
            reviewNote: response || appeal.account.reviewNote,
          },
        }),
      ]);
    } else {
      await prisma.scraperAppeal.update({
        where: { id: appeal.id },
        data: {
          ...handled,
          status: "rejected",
          cooldownUntil: new Date(now.getTime() + APPEAL_COOLDOWN_DAYS * 24 * 60 * 60 * 1000),
        },
      });
    }

    revalidate(appeal.userId);
    revalidatePath("/profile/standing");
    return { ok: true };
  } catch (error) {
    console.error("[Admin Scrapers] Appeal answer failed:", error);
    return { ok: false, error: t("adminScrapers.errors.saveFailed") };
  }
}

/**
 * Confirm every account of a group that may be confirmed (a strong signal the bot saw itself still
 * counts); the others are left in review. Returns how many were confirmed.
 */
export async function confirmScraperCluster(input: {
  clusterId: string;
  note?: string;
}): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const t = await getT();
  try {
    const gate = await requireSiteAdmin();
    if (!gate.ok) return gate;

    const clusterId = String(input?.clusterId ?? "");
    const note =
      String(input?.note ?? "")
        .trim()
        .slice(0, NOTE_MAX) || null;
    if (!clusterId) return { ok: false, error: t("adminScrapers.errors.notFound") };

    const accounts = await prisma.scraperAccount.findMany({
      where: { clusterId, status: { not: "confirmed" } },
      include: { evidence: true },
    });
    const now = new Date();
    const ready = accounts
      .filter((account) => canConfirm(account.evidence, now))
      .map((a) => a.userId);

    if (ready.length) {
      await prisma.scraperAccount.updateMany({
        where: { userId: { in: ready } },
        data: { status: "confirmed", reviewedBy: gate.admin.id, reviewedAt: now, reviewNote: note },
      });
    }

    revalidatePath("/admin/scrapers");
    for (const userId of ready) revalidatePath(`/admin/scrapers/${userId}`);
    return { ok: true, count: ready.length };
  } catch (error) {
    console.error("[Admin Scrapers] Group confirmation failed:", error);
    return { ok: false, error: t("adminScrapers.errors.saveFailed") };
  }
}
