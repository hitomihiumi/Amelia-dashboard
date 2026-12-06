"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Column, Row, Text, Textarea, useToast } from "@once-ui-system/core";
import { useT } from "@/i18n/client";
import { answerScraperAppeal } from "@/app/admin/scrapers/actions";

/** Approve or reject one open appeal. */
export function AppealAnswer({ appealId }: { appealId: string }) {
  const t = useT();
  const router = useRouter();
  const { addToast } = useToast();
  const [response, setResponse] = useState("");
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [refreshing, startRefresh] = useTransition();

  const answer = async (approve: boolean) => {
    setBusy(approve ? "approve" : "reject");
    try {
      const result = await answerScraperAppeal({ appealId, approve, response });
      if (result.ok) {
        addToast({
          variant: "success",
          message: t(approve ? "adminScrapers.answer.approved" : "adminScrapers.answer.rejected"),
        });
        startRefresh(() => router.refresh());
      } else {
        addToast({ variant: "danger", message: result.error });
      }
    } catch {
      addToast({ variant: "danger", message: t("adminScrapers.errors.saveFailed") });
    } finally {
      setBusy(null);
    }
  };

  const pending = busy !== null || refreshing;

  return (
    <Column gap="8" paddingTop="8">
      <Textarea
        id={`appeal-response-${appealId}`}
        label={t("adminScrapers.answer.response")}
        lines={3}
        maxLength={1000}
        value={response}
        onChange={(event) => setResponse(event.target.value)}
      />
      <Text textVariant="body-default-xs" onBackground="neutral-weak">
        {t("adminScrapers.answer.responseHint")}
      </Text>
      <Row gap="8" wrap>
        <Button
          size="s"
          variant="primary"
          loading={busy === "approve"}
          disabled={pending}
          onClick={() => answer(true)}
        >
          {t("adminScrapers.answer.approve")}
        </Button>
        <Button
          size="s"
          variant="secondary"
          loading={busy === "reject"}
          disabled={pending || response.trim().length === 0}
          onClick={() => answer(false)}
        >
          {t("adminScrapers.answer.reject")}
        </Button>
      </Row>
    </Column>
  );
}
