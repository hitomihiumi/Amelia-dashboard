import React from "react";
import { Avatar, Button, Column, Feedback, Icon, Row, Tag, Text } from "@once-ui-system/core";
import { getFormatters, getT } from "@/i18n/server";
import type { PublicAccount, PublicStatus } from "@/lib/antiScraper/public";
import styles from "./Lookup.module.scss";

export const STATUS_SCHEME: Record<PublicStatus, "success" | "warning" | "danger"> = {
  none: "success",
  suspected: "warning",
  confirmed: "danger",
};

/** One answer of the check. `mine`: the account is the viewer's own. */
export async function LookupResult({ account, mine }: { account: PublicAccount; mine: boolean }) {
  const t = await getT();
  const { date, number } = await getFormatters();
  const name = account.username ?? account.userId;

  return (
    <Column
      fillWidth
      gap="20"
      padding="24"
      radius="l"
      border="neutral-alpha-medium"
      background="surface"
    >
      <Row fillWidth gap="16" vertical="center" wrap>
        <Avatar
          size="l"
          src={account.avatarUrl ?? undefined}
          value={account.avatarUrl ? undefined : (Array.from(name)[0]?.toUpperCase() ?? "?")}
          unoptimized
        />
        {/* Wide enough for a name, so on a phone the status moves to the next line. */}
        <Column gap="4" flex={1} style={{ minWidth: "12rem" }}>
          <Text textVariant="heading-strong-m" style={{ overflowWrap: "anywhere" }}>
            {name}
          </Text>
          {account.username && (
            <Text textVariant="body-default-s" onBackground="neutral-weak">
              {account.userId}
            </Text>
          )}
        </Column>
        <Tag size="l" tone={STATUS_SCHEME[account.status]}>
          {t(`scrapers.lookup.status.${account.status}`)}
        </Tag>
      </Row>

      <Text textVariant="body-default-m" onBackground="neutral-medium">
        {t(`scrapers.lookup.explain.${account.status}`)}
      </Text>

      {account.status === "confirmed" && (
        <>
          <div className={styles.stats}>
            {[
              {
                label: t("scrapers.lookup.stats.servers"),
                value: account.guildsSeen !== null ? number(account.guildsSeen) : "—",
              },
              {
                label: t("scrapers.lookup.stats.confirmed"),
                value: account.confirmedAt ? date(account.confirmedAt) : "—",
              },
            ].map((stat) => (
              <Column key={stat.label} gap="4" padding="16" radius="m" border>
                <Text textVariant="label-default-s" onBackground="neutral-weak">
                  {stat.label}
                </Text>
                <Text textVariant="heading-strong-s">{stat.value}</Text>
              </Column>
            ))}
          </div>

          {account.kinds.length > 0 && (
            <Column gap="8">
              <Text textVariant="label-strong-s">{t("scrapers.lookup.evidence")}</Text>
              {account.kinds.map((kind) => (
                <Row key={kind} gap="8" vertical="center">
                  <Icon name="shield" size="xs" onBackground="danger-weak" />
                  <Text textVariant="body-default-s">{t(`scrapers.kinds.${kind}`)}</Text>
                </Row>
              ))}
            </Column>
          )}
        </>
      )}

      {mine && account.status !== "none" && (
        <Feedback tone="info" description={t("scrapers.lookup.mine")}>
          <Row paddingTop="8">
            <Button href="/profile/standing" size="s" variant="secondary" prefixIcon="shield">
              {t("scrapers.lookup.myStanding")}
            </Button>
          </Row>
        </Feedback>
      )}
    </Column>
  );
}
