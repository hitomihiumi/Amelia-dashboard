import "server-only";

import type { ModerationCase, ModerationSubmission, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/db";
import { withLock } from "@/lib/db/lock";
import { Guild } from "@/lib/db/Guild";
import {
  clearMemberTimeout,
  editChannelMessage,
  postChannelMessage,
  removeGuildBan,
  sendDirectMessage,
} from "@/lib/discord/rest";
import type {
  ModerationForm,
  ModerationSubmissionAnswer,
  ModerationSubmissionKind,
  ModerationSubmissionStatus,
} from "@/lib/db/types";
import { getT } from "@/i18n/server";
import {
  COLORS,
  buildCaseEmbed,
  buildSubmissionComponents,
  buildSubmissionEmbed,
} from "./embeds";

/** Allocate the next per-guild number without races. */
async function nextSequence(
  guildId: string,
  field: "modCaseSeq" | "modReportSeq" | "modAppealSeq",
  db: Prisma.TransactionClient = prisma,
): Promise<number> {
  await db.guild.upsert({
    where: { id: guildId },
    update: {},
    create: { id: guildId },
  });

  const row = await db.guild.update({
    where: { id: guildId },
    data: { [field]: { increment: 1 } },
    select: { modCaseSeq: true, modReportSeq: true, modAppealSeq: true },
  });

  return row[field];
}

export interface CreateSubmissionInput {
  guildId: string;
  kind: ModerationSubmissionKind;
  authorId: string;
  targetId: string | null;
  caseId: string | null;
  form: ModerationForm;
  answers: ModerationSubmissionAnswer[];
}

export type CreateSubmissionResult =
  | { ok: true; submission: ModerationSubmission }
  | { ok: false; error: string };

/**
 * Store a submission and post it to the moderation channel.
 * Rate limits are enforced here so every caller gets the same rules.
 */
export async function createSubmission(
  input: CreateSubmissionInput,
): Promise<CreateSubmissionResult> {
  const { guildId, kind, authorId, form } = input;
  const t = await getT();

  if (!form.enabled)
    return { ok: false, error: t("site.submit.validation.formDisabled") };
  if (!form.channel)
    return { ok: false, error: t("site.submit.validation.notConfigured") };

  // The limits are counted and the submission is stored under one lock per author, so requests sent
  // at the same moment cannot all pass the same check and flood the moderation channel.
  const stored = await withLock(
    `submission:${guildId}:${kind}:${authorId}`,
    async (tx): Promise<CreateSubmissionResult> => {
      const pending = await tx.moderationSubmission.count({
        where: { guildId, kind, authorId, status: { in: ["pending", "in_review"] } },
      });

      if (pending >= form.max_pending) {
        return {
          ok: false,
          error: t("site.submit.validation.pendingLimit", { count: pending }),
        };
      }

      if (form.cooldown > 0) {
        const last = await tx.moderationSubmission.findFirst({
          where: { guildId, kind, authorId },
          orderBy: { createdAt: "desc" },
          select: { createdAt: true },
        });

        if (last) {
          const elapsed = (Date.now() - last.createdAt.getTime()) / 1000;
          if (elapsed < form.cooldown) {
            const wait = Math.ceil((form.cooldown - elapsed) / 60);
            return {
              ok: false,
              error: t("site.submit.validation.cooldown", { minutes: wait }),
            };
          }
        }
      }

      const number = await nextSequence(
        guildId,
        kind === "report" ? "modReportSeq" : "modAppealSeq",
        tx,
      );

      return {
        ok: true,
        submission: await tx.moderationSubmission.create({
          data: {
            guildId,
            number,
            kind,
            authorId,
            targetId: input.targetId,
            caseId: input.caseId,
            answers: input.answers as unknown as object,
            channelId: form.channel,
          },
        }),
      };
    },
  );
  if (!stored.ok) return stored;
  const { submission } = stored;

  const relatedCase = submission.caseId
    ? await prisma.moderationCase.findUnique({
        where: { id: submission.caseId },
      })
    : null;

  const messageId = await postChannelMessage(guildId, form.channel, {
    embeds: [
      buildSubmissionEmbed(submission, relatedCase, form.allow_anonymous),
    ],
    components: buildSubmissionComponents(submission),
  });

  if (messageId) {
    return {
      ok: true,
      submission: await prisma.moderationSubmission.update({
        where: { id: submission.id },
        data: { messageId },
      }),
    };
  }

  // The submission is stored either way — it stays visible in the dashboard queue.
  return { ok: true, submission };
}

export type ResolveResult =
  | { ok: true; submission: ModerationSubmission }
  | { ok: false; error: string };

/**
 * Approve, reject or claim a submission from the dashboard.
 * Mirrors `ModerationService.resolveSubmission` in the bot.
 */
export async function resolveSubmission(
  guildId: string,
  submissionId: string,
  status: ModerationSubmissionStatus,
  moderatorId: string,
  response: string | null,
): Promise<ResolveResult> {
  const t = await getT();
  const submission = await prisma.moderationSubmission.findUnique({
    where: { id: submissionId },
  });

  if (!submission || submission.guildId !== guildId) {
    return { ok: false, error: t("moderation.errors.submissionNotFound") };
  }
  if (submission.status === "approved" || submission.status === "rejected") {
    return { ok: false, error: t("moderation.errors.submissionHandled") };
  }

  // Only while it is still open: of two decisions made at once, the first one counts.
  const { count } = await prisma.moderationSubmission.updateMany({
    where: { id: submission.id, status: { in: ["pending", "in_review"] } },
    data: {
      status,
      handledBy: moderatorId,
      handledAt: status === "in_review" ? submission.handledAt : new Date(),
      response: response ?? submission.response,
    },
  });
  const updated = await prisma.moderationSubmission.findUnique({ where: { id: submission.id } });
  if (count === 0 || !updated) {
    return { ok: false, error: t("moderation.errors.submissionHandled") };
  }

  // Approving an appeal lifts the punishment it was filed against.
  if (status === "approved" && updated.kind === "appeal" && updated.caseId) {
    const related = await prisma.moderationCase.findUnique({
      where: { id: updated.caseId },
    });

    if (related?.active) {
      await revokeCase(
        guildId,
        related.caseNumber,
        moderatorId,
        `Appeal #${updated.number}`,
      );
    }
  }

  await refreshSubmissionMessage(updated);

  if (status === "approved" || status === "rejected") {
    await notifyAuthor(guildId, updated, status);
  }

  return { ok: true, submission: updated };
}

/** Re-render the submission message in the moderation channel. */
async function refreshSubmissionMessage(
  submission: ModerationSubmission,
): Promise<void> {
  if (!submission.channelId || !submission.messageId) return;

  const relatedCase = submission.caseId
    ? await prisma.moderationCase.findUnique({
        where: { id: submission.caseId },
      })
    : null;

  // The author of an anonymous report was promised to stay hidden in the channel, also after
  // somebody has handled the report.
  const form = (await new Guild(submission.guildId).get(
    `moderation.forms.${submission.kind === "appeal" ? "appeal" : "report"}`,
  )) as ModerationForm | null;

  await editChannelMessage(submission.guildId, submission.channelId, submission.messageId, {
    embeds: [buildSubmissionEmbed(submission, relatedCase, form?.allow_anonymous === true)],
    components: buildSubmissionComponents(submission),
  });
}

async function notifyAuthor(
  guildId: string,
  submission: ModerationSubmission,
  status: "approved" | "rejected",
): Promise<void> {
  const guild = new Guild(guildId);
  const form = (await guild.get(
    `moderation.forms.${submission.kind === "appeal" ? "appeal" : "report"}`,
  )) as ModerationForm | null;

  const custom =
    status === "approved" ? form?.approve_message : form?.reject_message;
  const kindLabel = submission.kind === "appeal" ? "appeal" : "report";

  const fields = submission.response
    ? [
        {
          name: "Moderator response",
          value: submission.response.slice(0, 1024),
        },
      ]
    : undefined;

  await sendDirectMessage(submission.authorId, {
    embeds: [
      {
        color: status === "approved" ? COLORS.success : COLORS.error,
        description:
          custom?.trim() ||
          `Your ${kindLabel} #${submission.number} has been ${status}.`,
        fields,
      },
    ],
  });
}

export type RevokeResult =
  | { ok: true; case: ModerationCase }
  | { ok: false; error: string };

/**
 * Revoke an active case: lift the punishment in Discord, close the case and
 * store the counterpart case (unwarn / unmute / unban).
 */
export async function revokeCase(
  guildId: string,
  caseNumber: number,
  moderatorId: string,
  reason: string,
): Promise<RevokeResult> {
  const t = await getT();
  const target = await prisma.moderationCase.findUnique({
    where: { guildId_caseNumber: { guildId, caseNumber } },
  });

  if (!target) {
    return {
      ok: false,
      error: t("moderation.errors.caseNotFound", { number: caseNumber }),
    };
  }
  if (!target.active) {
    return {
      ok: false,
      error: t("moderation.errors.caseRevoked", { number: caseNumber }),
    };
  }

  const revokeType = { warn: "unwarn", mute: "unmute", ban: "unban" }[
    target.type
  ];
  if (!revokeType)
    return { ok: false, error: t("moderation.errors.caseNotRevocable") };

  if (target.type === "ban") {
    const removed = await removeGuildBan(guildId, target.targetId, reason);
    if (!removed) {
      return { ok: false, error: t("moderation.errors.unbanRejected") };
    }
  }

  if (target.type === "mute") {
    // A time out may already have expired on its own — that is not an error.
    await clearMemberTimeout(guildId, target.targetId, reason);
  }

  await prisma.moderationCase.update({
    where: { id: target.id },
    data: {
      active: false,
      revokedAt: new Date(),
      revokedBy: moderatorId,
      revokeReason: reason,
    },
  });

  const created = await prisma.moderationCase.create({
    data: {
      guildId,
      caseNumber: await nextSequence(guildId, "modCaseSeq"),
      type: revokeType,
      targetId: target.targetId,
      moderatorId,
      reason,
      source: "dashboard",
      active: false,
    },
  });

  await logCase(guildId, created);
  await notifyRevocation(guildId, created);

  return { ok: true, case: created };
}

/** Post a case to the configured moderation log channel. */
export async function logCase(
  guildId: string,
  entry: ModerationCase,
): Promise<void> {
  const guild = new Guild(guildId);
  const channelId = (await guild.get("moderation.log_channel")) as
    | string
    | null;
  if (!channelId) return;

  await postChannelMessage(guildId, channelId, { embeds: [buildCaseEmbed(entry)] });
}

async function notifyRevocation(
  guildId: string,
  entry: ModerationCase,
): Promise<void> {
  const guild = new Guild(guildId);
  if (!(await guild.get("moderation.dm_notify"))) return;

  await sendDirectMessage(entry.targetId, {
    embeds: [
      {
        color: COLORS.success,
        description: "Your punishment has been revoked.",
        fields: [{ name: "Reason", value: entry.reason.slice(0, 1024) }],
      },
    ],
  });
}
