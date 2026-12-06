import React from "react";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import {
  Button,
  Column,
  Feedback,
  Row,
  Tag,
  Text,
} from "@once-ui-system/core";
import { RevealFx } from "@once-ui-system/fx";
import { authOptions } from "@/lib/auth";
import { getFormatters, getT } from "@/i18n/server";
import { APPEAL_TEXT, getStanding } from "@/lib/antiScraper/public";
import { StandingScale } from "@/components/scrapers/StandingScale";
import { AppealForm } from "@/components/scrapers/AppealForm";
import styles from "@/components/scrapers/Standing.module.scss";

export const dynamic = "force-dynamic";

function Card({ children, gap = "16" }: { children: React.ReactNode; gap?: "8" | "16" }) {
  return (
    <Column
      fillWidth
      gap={gap}
      padding="24"
      radius="l"
      border="neutral-alpha-medium"
      background="surface"
    >
      {children}
    </Column>
  );
}

export default async function StandingPage() {
  const t = await getT();
  const { date, dateTime } = await getFormatters();
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/");

  const standing = await getStanding(session.user.id).catch((error) => {
    console.error("[Standing]:", error);
    return null;
  });

  const levels = {
    clear: t("scrapers.levels.clear"),
    watch: t("scrapers.levels.watch"),
    high: t("scrapers.levels.high"),
    confirmed: t("scrapers.levels.confirmed"),
    cleared: t("scrapers.levels.cleared"),
  };

  return (
    <>
      <RevealFx translateY={-0.5}>
        <Row fillWidth horizontal="between" vertical="center" gap="16" wrap>
          <Column gap="8">
            <Text as="h1" textVariant="heading-strong-xl">
              {t("scrapers.standing.title")}
            </Text>
            <Text textVariant="body-default-m" onBackground="neutral-weak">
              {t("scrapers.standing.description")}
            </Text>
          </Column>
          <Button href="/profile" variant="secondary" prefixIcon="chevronLeft">
            {t("common.nav.profile")}
          </Button>
        </Row>
      </RevealFx>

      {!standing ? (
        <Feedback tone="danger" description={t("scrapers.standing.errors.failed")} />
      ) : (
        <>
          <Card>
            <Text textVariant="label-default-s" onBackground="neutral-weak">
              {t("scrapers.standing.scaleLabel")}
            </Text>
            <StandingScale
              level={standing.level}
              labels={levels}
              ariaLabel={t("scrapers.standing.scaleLabel")}
            />
            <Column gap="4">
              <Row gap="8" vertical="center" wrap>
                <Text textVariant="heading-strong-m">{levels[standing.level]}</Text>
                {standing.level === "cleared" && standing.clearedAt && (
                  <Tag size="s" tone="info">
                    {t("scrapers.standing.clearedOn", { date: date(standing.clearedAt) })}
                  </Tag>
                )}
              </Row>
              <Text textVariant="body-default-m" onBackground="neutral-medium">
                {t(`scrapers.standing.explain.${standing.level}`)}
              </Text>
            </Column>
          </Card>

          {standing.evidence.length > 0 && (
            <Card gap="8">
              <Text textVariant="heading-strong-s" as="h2">
                {t("scrapers.standing.reasons")}
              </Text>
              <Text textVariant="body-default-xs" onBackground="neutral-weak">
                {t("scrapers.standing.reasonsHint")}
              </Text>
              <div>
                {standing.evidence.map((item) => (
                  <div key={item.id} className={styles.reason}>
                    <Row gap="8" vertical="center" wrap>
                      <Text textVariant="body-strong-s">{t(`scrapers.kinds.${item.kind}`)}</Text>
                      {item.disputed && (
                        <Tag size="s" tone="warning">
                          {t("scrapers.standing.disputed")}
                        </Tag>
                      )}
                    </Row>
                    <Text textVariant="body-default-xs" onBackground="neutral-weak">
                      {t("scrapers.standing.seenOn", { date: date(item.createdAt) })}
                      {item.expiresAt &&
                        ` · ${t("scrapers.standing.expires", { date: date(item.expiresAt) })}`}
                    </Text>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {(standing.appealBlock !== "level" || standing.appeals.length > 0) && (
            <Card>
              <Text textVariant="heading-strong-s" as="h2">
                {t("scrapers.standing.appeal.title")}
              </Text>
              {standing.appealBlock === null ? (
                <>
                  <Text textVariant="body-default-s" onBackground="neutral-weak">
                    {t("scrapers.standing.appeal.intro")}
                  </Text>
                  <AppealForm
                    evidence={standing.evidence.map((item) => ({
                      id: item.id,
                      label: `${t(`scrapers.kinds.${item.kind}`)} · ${date(item.createdAt)}`,
                    }))}
                    min={APPEAL_TEXT.min}
                    max={APPEAL_TEXT.max}
                  />
                </>
              ) : (
                <Feedback
                  tone="info"
                  description={t(`scrapers.standing.appeal.blocked.${standing.appealBlock}`, {
                    date: standing.cooldownUntil ? date(standing.cooldownUntil) : "",
                  })}
                />
              )}

              {standing.appeals.length > 0 && (
                <Column gap="8">
                  <Text textVariant="label-strong-s">{t("scrapers.standing.appeal.history")}</Text>
                  {standing.appeals.map((appeal) => (
                    <div key={appeal.id} className={styles.reason}>
                      <Row gap="8" vertical="center">
                        <Tag
                          size="s"
                          tone={
                            appeal.status === "approved"
                              ? "success"
                              : appeal.status === "rejected"
                                ? "danger"
                                : "warning"
                          }
                        >
                          {t(
                            `scrapers.standing.appeal.status.${appeal.status as "pending" | "approved" | "rejected"}`,
                          )}
                        </Tag>
                        <Text textVariant="body-default-xs" onBackground="neutral-weak">
                          {dateTime(appeal.createdAt)}
                        </Text>
                      </Row>
                      <Text textVariant="body-default-s" style={{ whiteSpace: "pre-wrap" }}>
                        {appeal.text}
                      </Text>
                      {appeal.response && (
                        <Text
                          textVariant="body-default-s"
                          onBackground="neutral-medium"
                          style={{ whiteSpace: "pre-wrap" }}
                        >
                          <strong>{t("scrapers.standing.appeal.answer")}:</strong> {appeal.response}
                        </Text>
                      )}
                    </div>
                  ))}
                </Column>
              )}
            </Card>
          )}
        </>
      )}
    </>
  );
}
