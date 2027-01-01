"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { withLock } from "@/lib/db/lock";
import { getT } from "@/i18n/server";
import { APPEAL_TEXT, getStanding } from "@/lib/antiScraper/public";

export type AppealResult = { ok: true } | { ok: false; error: string };

/**
 * The owner of an account appeals. Only their own account (the session decides), one open appeal at
 * a time, and none during the cooldown after a rejection. The disputed evidence is marked, so the
 * administrators see it at once.
 */
export async function submitScraperAppeal(input: {
  text: string;
  evidenceIds: string[];
}): Promise<AppealResult> {
  const t = await getT();
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) return { ok: false, error: t("scrapers.standing.errors.signIn") };

    const text = String(input?.text ?? "").trim();
    if (text.length < APPEAL_TEXT.min || text.length > APPEAL_TEXT.max) {
      return { ok: false, error: t("scrapers.standing.errors.textLength", APPEAL_TEXT) };
    }

    const standing = await getStanding(userId);
    if (standing.appealBlock === "level") {
      return { ok: false, error: t("scrapers.standing.errors.nothingToAppeal") };
    }
    if (standing.appealBlock === "pending")
      return { ok: false, error: t("scrapers.standing.errors.pending") };
    if (standing.appealBlock === "cooldown")
      return { ok: false, error: t("scrapers.standing.errors.cooldown") };

    // Only evidence the owner can see may be disputed.
    const visible = new Set(standing.evidence.map((item) => item.id));
    const evidenceIds = [...new Set((input?.evidenceIds ?? []).map(String))].filter((id) =>
      visible.has(id),
    );

    // Counted again under a lock: requests sent at the same moment must not open several appeals.
    const created = await withLock(`scraper-appeal:${userId}`, async (tx) => {
      const open = await tx.scraperAppeal.count({ where: { userId, status: "pending" } });
      if (open > 0) return false;
      await tx.scraperAppeal.create({ data: { userId, text, evidenceIds } });
      await tx.scraperEvidence.updateMany({
        where: { userId, id: { in: evidenceIds } },
        data: { disputed: true },
      });
      return true;
    });
    if (!created) return { ok: false, error: t("scrapers.standing.errors.pending") };

    revalidatePath("/profile/standing");
    revalidatePath(`/admin/scrapers/${userId}`);
    revalidatePath("/admin/scrapers");
    return { ok: true };
  } catch (error) {
    console.error("[Standing] Appeal failed:", error);
    return { ok: false, error: t("scrapers.standing.errors.failed") };
  }
}
