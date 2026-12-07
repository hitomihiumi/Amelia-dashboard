"use client";

import React, { useState, useTransition } from "react";
import { Button, Column, Grid, Input, Row, Tag, Text, useToast } from "@once-ui-system/core";
import { useRouter } from "next/navigation";
import { Section } from "@/components/dashboard/Section";
import { SectionGrid } from "@/components/layout/SectionGrid";
import { ConfirmIconButton } from "@/components/dashboard/ConfirmIconButton";
import type { AiRestrictions } from "@/lib/admin/ai";
import { useT } from "@/i18n/client";
import { addToBlacklist, pardonUser } from "./actions";

const day = (iso: string) => iso.slice(0, 10);

/**
 * Members the bot is not talking to on any server: the blacklist and the general ignores still
 * running. Like the premium panel these act at once.
 */
export function RestrictionsPanel({ restrictions }: { restrictions: AiRestrictions }) {
  const t = useT();
  const router = useRouter();
  const { addToast } = useToast();
  const [pending, startTransition] = useTransition();

  const [userId, setUserId] = useState("");
  const [note, setNote] = useState("");

  const run = (action: () => Promise<{ ok: true } | { ok: false; error: string }>, done: string) =>
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        addToast({ message: done, variant: "success" });
        router.refresh();
      } else {
        addToast({ message: result.error, variant: "danger" });
      }
    });

  const handleAdd = () =>
    run(async () => {
      const result = await addToBlacklist(userId, note);
      if (result.ok) {
        setUserId("");
        setNote("");
      }
      return result;
    }, t("adminAi.restrictions.added"));

  const rows = [
    ...restrictions.blacklist.map((row) => ({
      userId: row.userId,
      kind: "blacklist" as const,
      detail: `${t(row.auto ? "adminAi.restrictions.auto" : "adminAi.restrictions.manual")} · ${day(row.createdAt)}${row.note ? ` · ${row.note}` : ""}`,
    })),
    ...restrictions.ignored
      .filter((row) => !restrictions.blacklist.some((listed) => listed.userId === row.userId))
      .map((row) => ({
        userId: row.userId,
        kind: "ignored" as const,
        detail: t("adminAi.restrictions.until", { date: day(row.until) }),
      })),
  ];

  return (
    <SectionGrid>
      <Section
        title={t("adminAi.restrictions.title")}
        description={t("adminAi.restrictions.description")}
        span="full"
        num={4}
        icon="navAi"
      >
        <Grid
          fillWidth
          gap="16"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
            alignItems: "start",
          }}
        >
          <Input
            id="blacklist-user-id"
            label={t("adminAi.restrictions.userId")}
            placeholder="123456789012345678"
            inputMode="numeric"
            maxLength={20}
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
          />
          <Input
            id="blacklist-note"
            label={t("adminAi.restrictions.note")}
            placeholder={t("adminAi.restrictions.notePlaceholder")}
            maxLength={200}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Grid>

        <Row>
          <Button
            variant="primary"
            size="m"
            disabled={pending || !userId.trim()}
            loading={pending}
            onClick={handleAdd}
          >
            {t("adminAi.restrictions.add")}
          </Button>
        </Row>

        <Column fillWidth gap="8">
          <Text textVariant="label-default-s" onBackground="neutral-weak">
            {t("adminAi.restrictions.listTitle", { count: rows.length })}
          </Text>

          {rows.length === 0 ? (
            <Text textVariant="body-default-s" onBackground="neutral-weak">
              {t("adminAi.restrictions.empty")}
            </Text>
          ) : (
            rows.map((row) => (
              <Row
                key={`${row.kind}-${row.userId}`}
                fillWidth
                gap="16"
                padding="12"
                radius="m"
                border="neutral-medium"
                vertical="center"
                horizontal="between"
                s={{ direction: "column", vertical: "start" }}
              >
                <Column gap="2" minWidth={0}>
                  <Text textVariant="label-strong-m">{row.userId}</Text>
                  <Text textVariant="body-default-xs" onBackground="neutral-weak">
                    {row.detail}
                  </Text>
                </Column>

                <Row gap="12" vertical="center">
                  <Tag tone={row.kind === "blacklist" ? "danger" : "warning"} size="m">
                    {t(
                      row.kind === "blacklist"
                        ? "adminAi.restrictions.blacklisted"
                        : "adminAi.restrictions.ignored",
                    )}
                  </Tag>
                  <ConfirmIconButton
                    variant="confirm"
                    tooltip={t("adminAi.restrictions.pardon")}
                    confirmMessage={t("adminAi.restrictions.pardonConfirm")}
                    onConfirm={() =>
                      run(() => pardonUser(row.userId), t("adminAi.restrictions.pardoned"))
                    }
                  />
                </Row>
              </Row>
            ))
          )}
        </Column>
      </Section>
    </SectionGrid>
  );
}
