"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/db";
import { requireSiteAdmin } from "@/lib/admin/access";
import { IMPORT_WEIGHTS, SCRAPER_EVIDENCE_TTL_DAYS } from "@/lib/db/types/AntiScraper";
import { IMPORT_MAX, recountAccounts, snowflakeDate } from "@/lib/antiScraper/recount";
import { getT } from "@/i18n/server";

export type ImportResult =
  | { ok: true; added: number; updated: number }
  | { ok: false; error: string };
export type RollbackResult = { ok: true } | { ok: false; error: string };

const SNOWFLAKE = /^\d{17,20}$/;

/** `https://Example.org/list/` and `example.org/list` are the same source. */
function sourceKeyOf(source: string): string {
  return source
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");
}

/**
 * Import a public list of self-bots. Every account gets one `import` evidence per source (importing
 * the same source again adds nothing for accounts already in it). The evidence is manual: it puts an
 * account under watch but never lets an administrator confirm it on its own.
 */
export async function importScraperList(input: {
  source: string;
  note?: string;
  weight: number;
  ids: string[];
}): Promise<ImportResult> {
  const t = await getT();
  try {
    const gate = await requireSiteAdmin();
    if (!gate.ok) return gate;

    const source = String(input?.source ?? "")
      .trim()
      .slice(0, 200);
    const note =
      String(input?.note ?? "")
        .trim()
        .slice(0, 500) || null;
    if (source.length < 2) return { ok: false, error: t("adminScrapers.errors.importSource") };
    if (!(IMPORT_WEIGHTS as readonly number[]).includes(input?.weight)) {
      return { ok: false, error: t("adminScrapers.errors.importWeight") };
    }

    const ids = [...new Set((input?.ids ?? []).map(String).filter((id) => SNOWFLAKE.test(id)))];
    if (ids.length === 0) return { ok: false, error: t("adminScrapers.errors.importEmpty") };
    if (ids.length > IMPORT_MAX)
      return { ok: false, error: t("adminScrapers.errors.importTooMany") };

    const sourceKey = sourceKeyOf(source);
    const batch = await prisma.scraperImport.create({
      data: { source, sourceKey, note, weight: input.weight, createdBy: gate.admin.id },
    });

    const known = new Set(
      (
        await prisma.scraperAccount.findMany({
          where: { userId: { in: ids } },
          select: { userId: true },
        })
      ).map((row) => row.userId),
    );
    const fresh = ids.filter((id) => !known.has(id));

    await prisma.scraperAccount.createMany({
      data: fresh.map((userId) => ({ userId, accountCreatedAt: snowflakeDate(userId) })),
      skipDuplicates: true,
    });

    const expiresAt = new Date(
      Date.now() + (SCRAPER_EVIDENCE_TTL_DAYS.import ?? 180) * 24 * 60 * 60 * 1000,
    );
    const created = await prisma.scraperEvidence.createMany({
      data: ids.map((userId) => ({
        userId,
        kind: "import",
        weight: input.weight,
        automatic: false,
        data: { source, import_id: batch.id },
        dedupeKey: `import:${userId}:${sourceKey}`,
        expiresAt,
      })),
      skipDuplicates: true,
    });

    await prisma.scraperImport.update({ where: { id: batch.id }, data: { count: created.count } });
    await recountAccounts(ids);

    revalidatePath("/admin/scrapers");
    revalidatePath("/admin/scrapers/import");
    return { ok: true, added: fresh.length, updated: ids.length - fresh.length };
  } catch (error) {
    console.error("[Admin Scrapers] Import failed:", error);
    return { ok: false, error: t("adminScrapers.errors.saveFailed") };
  }
}

/**
 * Undo an import: its evidence goes, scores are recounted, and accounts left with nothing (no
 * evidence, no appeal, not reviewed) are deleted.
 */
export async function rollbackScraperImport(input: { id: string }): Promise<RollbackResult> {
  const t = await getT();
  try {
    const gate = await requireSiteAdmin();
    if (!gate.ok) return gate;

    const batch = await prisma.scraperImport.findUnique({ where: { id: String(input?.id ?? "") } });
    if (!batch) return { ok: false, error: t("adminScrapers.errors.importNotFound") };

    const where = { kind: "import", data: { path: ["import_id"], equals: batch.id } };
    const userIds = (
      await prisma.scraperEvidence.findMany({ where, select: { userId: true } })
    ).map((row) => row.userId);

    await prisma.scraperEvidence.deleteMany({ where });
    await prisma.scraperImport.delete({ where: { id: batch.id } });
    await recountAccounts(userIds);
    await prisma.scraperAccount.deleteMany({
      where: {
        userId: { in: userIds },
        status: "suspected",
        reviewedAt: null,
        evidence: { none: {} },
        appeals: { none: {} },
      },
    });

    revalidatePath("/admin/scrapers");
    revalidatePath("/admin/scrapers/import");
    return { ok: true };
  } catch (error) {
    console.error("[Admin Scrapers] Rollback failed:", error);
    return { ok: false, error: t("adminScrapers.errors.saveFailed") };
  }
}
