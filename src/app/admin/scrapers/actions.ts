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
