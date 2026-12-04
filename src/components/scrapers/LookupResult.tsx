import React from "react";
import { Button, Column, List, ListItem, Row, Tag, Text } from "@once-ui-system/core";
import { getFormatters, getT } from "@/i18n/server";
import type { PublicAccount, PublicStatus } from "@/lib/antiScraper/public";

const SCHEME: Record<PublicStatus, "success" | "warning" | "danger"> = {
  none: "success",
  suspected: "warning",
  confirmed: "danger",
};

/** One answer of the public check. */
export async function LookupResult({ account }: { account: PublicAccount }) {
  const t = await getT();
  const { date } = await getFormatters();
  const name = account.username ?? account.userId;

  return (
    <Column
      fillWidth
      gap="16"
      padding="24"
      radius="l"
      border="neutral-alpha-medium"
      background="surface"
    >
      <Row gap="16" vertical="center" wrap>
        {account.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={account.avatarUrl}
            alt=""
            width={48}
            height={48}
            style={{ borderRadius: "50%", flexShrink: 0 }}
          />
        ) : null}
        <Column gap="4" flex={1} minWidth={0}>
          <Text variant="heading-strong-m" style={{ overflowWrap: "anywhere" }}>
            {name}
          </Text>
          {account.username && (
            <Text variant="body-default-s" onBackground="neutral-weak">
              {account.userId}
            </Text>
          )}
        </Column>
        <Tag size="m" scheme={SCHEME[account.status]}>
          {t(`scrapers.lookup.status.${account.status}`)}
        </Tag>
      </Row>

      <Text variant="body-default-m" onBackground="neutral-medium">
        {t(`scrapers.lookup.explain.${account.status}`)}
      </Text>

      {account.status === "confirmed" && (
        <Column gap="8">
          {account.kinds.length > 0 && (
            <>
              <Text variant="label-strong-s">{t("scrapers.lookup.evidence")}</Text>
              <List as="ul" textVariant="body-default-s" gap="4">
                {account.kinds.map((kind) => (
                  <ListItem key={kind}>{t(`scrapers.kinds.${kind}`)}</ListItem>
                ))}
              </List>
            </>
          )}
          <Text variant="body-default-s" onBackground="neutral-weak">
            {[
              account.guildsSeen !== null
                ? t("scrapers.lookup.servers", { count: account.guildsSeen })
                : null,
              account.confirmedAt
                ? t("scrapers.lookup.confirmedAt", { date: date(account.confirmedAt) })
                : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </Text>
        </Column>
      )}

      {account.status !== "none" && (
        <Row>
          <Button href="/profile/standing" variant="secondary" size="s" prefixIcon="user">
            {t("scrapers.lookup.mine")}
          </Button>
        </Row>
      )}
    </Column>
  );
}
