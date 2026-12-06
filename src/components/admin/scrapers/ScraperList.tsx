import React from "react";
import Link from "next/link";
import { Column, Row, Tag, Text } from "@once-ui-system/core";
import { getFormatters, getT } from "@/i18n/server";
import { SCRAPER_PAGE_SIZE, type ScrapersOverview } from "@/lib/admin/scrapers";
import { AdminCard } from "@/components/admin/AdminPage";
import { Avatar } from "./Avatar";
import { LevelTag } from "./LevelTag";
import styles from "./Scrapers.module.scss";

export async function ScraperList({
  overview,
  pageHref,
}: {
  overview: ScrapersOverview;
  pageHref: (page: number) => string;
}) {
  const t = await getT();
  const { number, relative } = await getFormatters();

  if (overview.rows.length === 0) {
    return (
      <AdminCard>
        <Text textVariant="heading-strong-s">{t("adminScrapers.empty.title")}</Text>
        <Text textVariant="body-default-s" onBackground="neutral-weak">
          {t("adminScrapers.empty.text")}
        </Text>
      </AdminCard>
    );
  }

  return (
    <Column fillWidth gap="16">
      <Column fillWidth radius="l" border="neutral-medium" background="surface" overflow="hidden">
        <div className={styles.listHead} aria-hidden>
          <span>{t("adminScrapers.columns.account")}</span>
          <span>{t("adminScrapers.columns.level")}</span>
          <span>{t("adminScrapers.columns.score")}</span>
          <span>{t("adminScrapers.columns.servers")}</span>
          <span>{t("adminScrapers.columns.reports")}</span>
          <span>{t("adminScrapers.columns.lastSeen")}</span>
        </div>

        {overview.rows.map((row) => {
          const name = row.username ?? row.userId;
          return (
            <Link
              key={row.userId}
              href={`/admin/scrapers/${row.userId}`}
              className={styles.row}
              aria-label={t("adminScrapers.openAccount", { name })}
            >
              <Row gap="12" vertical="center" minWidth={0}>
                <Avatar url={row.avatarUrl} name={name} />
                <Column minWidth={0} gap="2">
                  <Row gap="8" vertical="center" minWidth={0}>
                    <span className={styles.name}>{name}</span>
                    {row.pendingAppeal && (
                      <Tag size="s" tone="warning">
                        {t("adminScrapers.appealTag")}
                      </Tag>
                    )}
                  </Row>
                  <Text textVariant="body-default-xs" onBackground="neutral-weak">
                    {row.userId}
                  </Text>
                </Column>
              </Row>
              <span className={`${styles.cell} ${styles.keep}`}>
                <LevelTag level={row.level} label={t(`adminScrapers.levels.${row.level}`)} />
              </span>
              <span className={styles.cell}>{number(row.score)}</span>
              <span className={styles.cell}>{number(row.guildsSeen)}</span>
              <span className={styles.cell}>{number(row.reports)}</span>
              <span className={styles.cell}>
                <Text textVariant="body-default-s" onBackground="neutral-weak">
                  {relative(row.lastSeenAt)}
                </Text>
              </span>
            </Link>
          );
        })}
      </Column>

      {overview.pages > 1 && (
        <Row fillWidth horizontal="between" vertical="center" gap="12">
          <Text textVariant="body-default-s" onBackground="neutral-weak">
            {t("adminScrapers.pageOf", {
              from: (overview.page - 1) * SCRAPER_PAGE_SIZE + 1,
              to: Math.min(overview.page * SCRAPER_PAGE_SIZE, overview.total),
              total: overview.total,
            })}
          </Text>
          <Row gap="8">
            {overview.page > 1 && (
              <Link href={pageHref(overview.page - 1)}>
                <Text textVariant="label-strong-s">{t("adminScrapers.prev")}</Text>
              </Link>
            )}
            {overview.page < overview.pages && (
              <Link href={pageHref(overview.page + 1)}>
                <Text textVariant="label-strong-s">{t("adminScrapers.next")}</Text>
              </Link>
            )}
          </Row>
        </Row>
      )}
    </Column>
  );
}
