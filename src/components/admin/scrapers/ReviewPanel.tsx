"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Column, Dialog, Row, Text, Textarea, useToast } from "@once-ui-system/core";
import { AdminCard } from "@/components/admin/AdminPage";
import { useT } from "@/i18n/client";
import {
  type ScraperActionResult,
  type ScraperDecision,
  deleteScraper,
  reviewScraper,
} from "@/app/admin/scrapers/actions";

const NOTE_MAX = 500;

interface Props {
  userId: string;
  status: string;
  canConfirm: boolean;
  note: string | null;
  /** Pre-formatted line about the last decision. */
  last: string | null;
}

/** Confirm, clear, send back to review or delete one account. */
export function ReviewPanel({ userId, status, canConfirm, note: savedNote, last }: Props) {
  const t = useT();
  const router = useRouter();
  const { addToast } = useToast();
  const [note, setNote] = useState(savedNote ?? "");
  const [busy, setBusy] = useState<ScraperDecision | "delete" | null>(null);
  const [askDelete, setAskDelete] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  const pending = busy !== null || refreshing;

  const run = async (
    kind: ScraperDecision | "delete",
    action: () => Promise<ScraperActionResult>,
    success: string,
    after?: () => void,
  ) => {
    setBusy(kind);
    try {
      const result = await action();
      if (result.ok) {
        addToast({ message: success, variant: "success" });
        if (after) after();
        else startRefresh(() => router.refresh());
      } else {
        addToast({ message: result.error, variant: "danger" });
      }
    } catch (error) {
      console.error("[Admin Scrapers] Action failed:", error);
      addToast({ message: t("adminScrapers.errors.saveFailed"), variant: "danger" });
    } finally {
      setBusy(null);
    }
  };

  const decide = (decision: ScraperDecision, success: string) =>
    run(decision, () => reviewScraper({ userId, decision, note }), success);

  return (
    <AdminCard gap="16">
      <Text textVariant="heading-strong-s" as="h2">
        {t("adminScrapers.review.title")}
      </Text>
      {last && (
        <Text textVariant="body-default-xs" onBackground="neutral-weak">
          {last}
        </Text>
      )}

      <Column gap="4">
        <Textarea
          id="scraper-review-note"
          label={t("adminScrapers.review.note")}
          lines={4}
          value={note}
          maxLength={NOTE_MAX}
          onChange={(event) => setNote(event.target.value)}
        />
        <Text textVariant="body-default-xs" onBackground="neutral-weak">
          {t("adminScrapers.review.noteHint")}
        </Text>
      </Column>

      <Column gap="8">
        {status !== "confirmed" && (
          <>
            <Button
              fillWidth
              tone="danger"
              disabled={!canConfirm || pending}
              loading={busy === "confirm"}
              onClick={() => decide("confirm", t("adminScrapers.review.confirmed"))}
            >
              {t("adminScrapers.review.confirm")}
            </Button>
            {!canConfirm && (
              <Text textVariant="body-default-xs" onBackground="neutral-weak">
                {t("adminScrapers.review.confirmHint")}
              </Text>
            )}
          </>
        )}
        {status !== "cleared" && (
          <Button
            fillWidth
            variant="secondary"
            disabled={pending || note.trim().length === 0}
            loading={busy === "clear"}
            onClick={() => decide("clear", t("adminScrapers.review.cleared"))}
          >
            {t("adminScrapers.review.clear")}
          </Button>
        )}
        {status !== "suspected" && (
          <Button
            fillWidth
            variant="secondary"
            prefixIcon="refresh"
            disabled={pending}
            loading={busy === "reopen"}
            onClick={() => decide("reopen", t("adminScrapers.review.reopened"))}
          >
            {t("adminScrapers.review.reopen")}
          </Button>
        )}
        <Button fillWidth variant="tertiary" disabled={pending} onClick={() => setAskDelete(true)}>
          {t("adminScrapers.review.delete")}
        </Button>
      </Column>

      <Dialog
        open={askDelete}
        onClose={() => setAskDelete(false)}
        title={t("adminScrapers.review.delete")}
        description={t("adminScrapers.review.deleteConfirm")}
        footer={
          <Row gap="8" horizontal="end" fillWidth>
            <Button variant="secondary" onClick={() => setAskDelete(false)}>
              {t("common.actions.cancel")}
            </Button>
            <Button
              tone="danger"
              loading={busy === "delete"}
              onClick={() =>
                run(
                  "delete",
                  () => deleteScraper({ userId }),
                  t("adminScrapers.review.deleted"),
                  () => {
                    setAskDelete(false);
                    router.push("/admin/scrapers");
                  },
                )
              }
            >
              {t("adminScrapers.review.delete")}
            </Button>
          </Row>
        }
      />
    </AdminCard>
  );
}
