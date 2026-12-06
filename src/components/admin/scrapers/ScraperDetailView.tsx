import React from "react";
import { Button, Column, Row, Tag, Text } from "@once-ui-system/core";
import { getFormatters, getT } from "@/i18n/server";
import type { ScraperDetail } from "@/lib/admin/scrapers";
import { AdminCard } from "@/components/admin/AdminPage";
import { Avatar } from "./Avatar";
import { LevelTag } from "./LevelTag";
import { ReviewPanel } from "./ReviewPanel";
import { AppealAnswer } from "./AppealAnswer";
import { ConfirmCluster } from "./ConfirmCluster";
import Link from "next/link";
import styles from "./Scrapers.module.scss";

export async function ScraperDetailView({ account }: { account: ScraperDetail }) {
  const t = await getT();
  const { number, date, dateTime, relative } = await getFormatters();
  const name = account.username ?? account.userId;

  const tiles = [
    { label: t("adminScrapers.detail.score"), value: number(account.score) },
    { label: t("adminScrapers.detail.servers"), value: number(account.guildsSeen) },
    { label: t("adminScrapers.detail.created"), value: date(account.accountCreatedAt) },
    { label: t("adminScrapers.detail.lastSeen"), value: relative(account.lastSeenAt) },
  ];

  return (
    <Column fillWidth gap="16">
      <AdminCard>
        <Row gap="16" vertical="center" wrap>
          <Avatar url={account.avatarUrl} name={name} large />
          <Column gap="4" minWidth={0} flex={1}>
            <Text textVariant="heading-strong-l">{name}</Text>
            <Text textVariant="body-default-s" onBackground="neutral-weak">
              {account.userId} · {t("adminScrapers.detail.firstSeen")} {date(account.firstSeenAt)}
            </Text>
          </Column>
          <LevelTag level={account.level} label={t(`adminScrapers.levels.${account.level}`)} />
        </Row>
      </AdminCard>

      <div className={styles.tiles}>
        {tiles.map((tile) => (
          <Column
            key={tile.label}
            gap="4"
            padding="16"
            radius="l"
            border="neutral-medium"
            background="surface"
            minWidth={0}
          >
            <Text textVariant="label-default-s" onBackground="neutral-weak">
              {tile.label}
            </Text>
            <Text textVariant="heading-strong-l" style={{ fontVariantNumeric: "tabular-nums" }}>
              {tile.value}
            </Text>
          </Column>
        ))}
      </div>

      <div className={styles.layout}>
        <Column gap="16" minWidth={0}>
          <AdminCard gap="8">
            <Text textVariant="heading-strong-s" as="h2">
              {t("adminScrapers.detail.evidence")}
            </Text>
            <Text textVariant="body-default-xs" onBackground="neutral-weak">
              {t("adminScrapers.detail.evidenceHint")}
            </Text>

            {account.evidence.length === 0 && (
              <Text textVariant="body-default-s">{t("adminScrapers.detail.noEvidence")}</Text>
            )}

            <div>
              {account.evidence.map((item) => (
                <div
                  key={item.id}
                  className={`${styles.evidence} ${item.counts ? "" : styles.faded}`}
                >
                  <Row gap="12" vertical="center" wrap>
                    <span className={styles.weight}>
                      {t("adminScrapers.detail.weight", { weight: item.weight })}
                    </span>
                    <Text textVariant="body-strong-s">
                      {t(`adminScrapers.kinds.${item.kind}` as any)}
                    </Text>
                    {!item.automatic && (
                      <Tag size="s" tone="neutral">
                        {t("adminScrapers.detail.manual")}
                      </Tag>
                    )}
                    {item.disputed && (
                      <Tag size="s" tone="warning">
                        {t("adminScrapers.detail.disputed")}
                      </Tag>
                    )}
                    {item.inactiveReason === "expired" && (
                      <Tag size="s" tone="neutral">
                        {t("adminScrapers.detail.expired")}
                      </Tag>
                    )}
                    {item.inactiveReason === "before_clearing" && (
                      <Tag size="s" tone="neutral">
                        {t("adminScrapers.detail.beforeClearing")}
                      </Tag>
                    )}
                  </Row>
                  <Text textVariant="body-default-xs" onBackground="neutral-weak">
                    {dateTime(item.createdAt)}
                    {item.guild &&
                      ` · ${t("adminScrapers.detail.onServer", { server: item.guild.name })}`}
                    {item.counts &&
                      item.expiresAt &&
                      ` · ${t("adminScrapers.detail.expires", { date: date(item.expiresAt) })}`}
                  </Text>
                  {item.burst.length > 0 && (
                    <Text textVariant="body-default-xs" onBackground="neutral-weak">
                      {t("adminScrapers.detail.burst", {
                        servers: item.burst.map((guild) => guild.name).join(", "),
                      })}
                    </Text>
                  )}
                  {item.kind === "report" && (
                    <Text textVariant="body-default-xs" onBackground="neutral-weak">
                      {t("adminScrapers.detail.reportBy", {
                        id: item.reporterId ?? "—",
                        reason: item.reason ?? "",
                      })}
                    </Text>
                  )}
                </div>
              ))}
            </div>
          </AdminCard>

          {account.cluster && (
            <AdminCard gap="8">
              <Row gap="8" vertical="center" horizontal="between" wrap>
                <Column gap="2">
                  <Text textVariant="heading-strong-s" as="h2">
                    {t("adminScrapers.cluster.title")}
                  </Text>
                  <Text textVariant="body-default-xs" onBackground="neutral-weak">
                    {account.cluster.kind === "cohort"
                      ? t("adminScrapers.cluster.cohort", { server: account.cluster.server ?? "" })
                      : t("adminScrapers.cluster.avatar")}
                    {" · "}
                    {t("adminScrapers.cluster.members", { count: account.cluster.count })}
                  </Text>
                </Column>
                <Row gap="8" wrap>
                  <Button
                    size="s"
                    variant="tertiary"
                    href={`/admin/scrapers?cluster=${encodeURIComponent(account.cluster.id)}`}
                  >
                    {t("adminScrapers.cluster.open")}
                  </Button>
                  <ConfirmCluster clusterId={account.cluster.id} />
                </Row>
              </Row>
              <Text textVariant="body-default-xs" onBackground="neutral-weak">
                {t("adminScrapers.cluster.confirmAllHint")}
              </Text>
              {account.cluster.members.map((member) => (
                <Row key={member.userId} gap="12" vertical="center" paddingY="4">
                  <Link href={`/admin/scrapers/${member.userId}`}>
                    <Text textVariant="body-strong-s">{member.username ?? member.userId}</Text>
                  </Link>
                  <Text textVariant="body-default-xs" onBackground="neutral-weak">
                    {number(member.score)}
                  </Text>
                  <LevelTag
                    level={member.level}
                    label={t(`adminScrapers.levels.${member.level}`)}
                  />
                </Row>
              ))}
            </AdminCard>
          )}

          <AdminCard gap="8">
            <Text textVariant="heading-strong-s" as="h2">
              {t("adminScrapers.detail.appeals")}
            </Text>
            {account.appeals.length === 0 ? (
              <Text textVariant="body-default-s" onBackground="neutral-weak">
                {t("adminScrapers.detail.noAppeals")}
              </Text>
            ) : (
              account.appeals.map((appeal) => (
                <Column key={appeal.id} gap="4" paddingY="8">
                  <Row gap="8" vertical="center">
                    <Tag size="s" tone={appeal.status === "pending" ? "warning" : "neutral"}>
                      {t(`adminScrapers.detail.appealStatus.${appeal.status}` as any)}
                    </Tag>
                    <Text textVariant="body-default-xs" onBackground="neutral-weak">
                      {dateTime(appeal.createdAt)}
                    </Text>
                  </Row>
                  <Text textVariant="body-default-s" style={{ whiteSpace: "pre-wrap" }}>
                    {appeal.text}
                  </Text>
                  {appeal.disputed > 0 && (
                    <Text textVariant="body-default-xs" onBackground="neutral-weak">
                      {t("adminScrapers.answer.disputed", { count: appeal.disputed })}
                    </Text>
                  )}
                  {appeal.status === "pending" ? (
                    <AppealAnswer appealId={appeal.id} />
                  ) : (
                    <>
                      {appeal.response && (
                        <Text
                          textVariant="body-default-s"
                          onBackground="neutral-medium"
                          style={{ whiteSpace: "pre-wrap" }}
                        >
                          {appeal.response}
                        </Text>
                      )}
                      {appeal.handledAt && (
                        <Text textVariant="body-default-xs" onBackground="neutral-weak">
                          {t("adminScrapers.answer.handled", {
                            by: appeal.handledBy ?? "—",
                            date: dateTime(appeal.handledAt),
                          })}
                        </Text>
                      )}
                    </>
                  )}
                </Column>
              ))
            )}
          </AdminCard>
        </Column>

        <ReviewPanel
          userId={account.userId}
          status={account.status}
          canConfirm={account.canConfirm}
          note={account.review.note}
          last={
            account.review.at
              ? t("adminScrapers.review.last", {
                  by: account.review.by ?? "—",
                  date: dateTime(account.review.at),
                })
              : null
          }
        />
      </div>
    </Column>
  );
}
