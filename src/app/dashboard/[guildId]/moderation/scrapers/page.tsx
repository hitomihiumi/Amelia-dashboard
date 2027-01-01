import React from "react";
import { requireGuildAccess } from "@/lib/dashboard/access";
import { getServerSession } from "next-auth";
import { Column, Feedback, Row, Tag, Text } from "@once-ui-system/core";
import { PageHeader } from "@/components/layout/PageHeader";
import { authOptions } from "@/lib/auth";
import { Guild } from "@/lib/db/Guild";
import { fetchGuildTextChannels } from "@/lib/discord/channels-api";
import { DISCORD_SESSION_EXPIRED_ERROR } from "@/lib/auth-errors";
import type { ChannelPickOption } from "@/lib/discord/channel-type";
import { normalizeAntiScraperSettings } from "@/lib/db/types/AntiScraper";
import { getGuildSightings, getTrap } from "@/lib/antiScraper/guild";
import { getFormatters, getT } from "@/i18n/server";
import { ScrapersForm } from "./ScrapersForm";

const LEVEL_SCHEME = { watch: "warning", high: "danger", confirmed: "danger" } as const;

export default async function AntiScraperPage({
  params,
}: { params: Promise<{ guildId: string }> }) {
  const { guildId } = await params;
  await requireGuildAccess(guildId);
  const t = await getT();
  const { relative, number, date, dateTime } = await getFormatters();
  const session = await getServerSession(authOptions);

  const loadChannels = async () => {
    if (!session?.accessToken)
      return { channels: [] as ChannelPickOption[], error: null as string | null };
    try {
      return {
        channels: (await fetchGuildTextChannels(
          session.accessToken,
          guildId,
        )) as ChannelPickOption[],
        error: null,
      };
    } catch (e) {
      return {
        channels: [] as ChannelPickOption[],
        error: e instanceof Error ? e.message : t("moderation.errors.loadServerData"),
      };
    }
  };

  const [discord, stored, sightings] = await Promise.all([
    loadChannels(),
    new Guild(guildId).get("moderation.anti_scraper"),
    getGuildSightings(guildId).catch((error) => {
      console.error("[Anti-scraper sightings]:", error);
      return [];
    }),
  ]);

  const settings = normalizeAntiScraperSettings(stored);
  const trap = await getTrap(settings.honeypot).catch((error) => {
    console.error("[Anti-scraper trap]:", error);
    return null;
  });

  return (
    <Column gap="24">
      <PageHeader title={t("scrapers.guild.title")} description={t("scrapers.guild.description")} />

      {discord.error &&
        (discord.error === DISCORD_SESSION_EXPIRED_ERROR ? (
          <Feedback
            tone="danger"
            title={t("moderation.errors.sessionExpiredTitle")}
            description={t("moderation.errors.sessionExpiredText")}
          />
        ) : (
          <Feedback
            tone="danger"
            title={t("moderation.errors.genericTitle")}
            description={discord.error}
          />
        ))}

      <ScrapersForm guildId={guildId} defaultSettings={settings} textChannels={discord.channels} />

      <Column
        fillWidth
        gap="16"
        padding="24"
        radius="l"
        border="neutral-medium"
        background="surface"
      >
        <Column gap="4">
          <Text textVariant="heading-strong-s" as="h2">
            {t("scrapers.guild.trap.title")}
          </Text>
          <Text textVariant="body-default-s" onBackground="neutral-weak">
            {t("scrapers.guild.trap.description")}
          </Text>
        </Column>

        {!trap ? (
          <Text textVariant="body-default-s">{t("scrapers.guild.trap.none")}</Text>
        ) : (
          <Column gap="12">
            <Text textVariant="body-default-s">
              {t("scrapers.guild.trap.channel")}: #
              {discord.channels.find((channel) => channel.id === trap.channelId)?.name ??
                trap.channelId}
              {" · "}
              {t("scrapers.guild.trap.created", { date: date(trap.createdAt) })}
            </Text>

            <Column gap="4">
              <Text textVariant="label-strong-s">{t("scrapers.guild.trap.beacon")}</Text>
              <Text textVariant="body-default-xs" onBackground="neutral-weak">
                {t("scrapers.guild.trap.beaconHint")}
              </Text>
            </Column>

            {!trap.beacon ? (
              <Text textVariant="body-default-s" onBackground="neutral-weak">
                {t("scrapers.guild.trap.noBeacon")}
              </Text>
            ) : (
              <Column gap="8">
                <Text textVariant="heading-strong-m">
                  {t("scrapers.guild.trap.hits", { count: trap.beacon.hits30 })}
                </Text>
                {trap.beacon.last.length === 0 ? (
                  <Text textVariant="body-default-s" onBackground="neutral-weak">
                    {t("scrapers.guild.trap.noHits")}
                  </Text>
                ) : (
                  <Column gap="4">
                    <Text textVariant="label-default-s" onBackground="neutral-weak">
                      {t("scrapers.guild.trap.lastHits")}
                    </Text>
                    {trap.beacon.last.map((hit) => (
                      <Text key={hit.at} textVariant="body-default-xs">
                        {dateTime(hit.at)} · {t("scrapers.guild.trap.browser")}:{" "}
                        {hit.browser ?? t("scrapers.guild.trap.unknown")} ·{" "}
                        {t("scrapers.guild.trap.from")}:{" "}
                        {hit.from ?? t("scrapers.guild.trap.unknown")}
                      </Text>
                    ))}
                  </Column>
                )}
              </Column>
            )}
          </Column>
        )}
      </Column>

      <Column
        fillWidth
        gap="16"
        padding="24"
        radius="l"
        border="neutral-medium"
        background="surface"
      >
        <Column gap="4">
          <Text textVariant="heading-strong-s" as="h2">
            {t("scrapers.guild.seen.title")}
          </Text>
          <Text textVariant="body-default-s" onBackground="neutral-weak">
            {t("scrapers.guild.seen.description")}
          </Text>
        </Column>

        {sightings.length === 0 ? (
          <Text textVariant="body-default-s">{t("scrapers.guild.seen.empty")}</Text>
        ) : (
          sightings.map((row) => (
            <Row
              key={row.userId}
              fillWidth
              gap="16"
              vertical="center"
              wrap
              paddingY="12"
              style={{ borderTop: "1px solid var(--neutral-alpha-weak)" }}
            >
              <Column gap="2" flex={1} minWidth={0} style={{ minWidth: "12rem" }}>
                <Text textVariant="body-strong-s">{row.username ?? row.userId}</Text>
                <Text textVariant="body-default-xs" onBackground="neutral-weak">
                  {row.userId} · {t("scrapers.guild.seen.lastSeen")} {relative(row.lastSeenAt)}
                </Text>
                <Text textVariant="body-default-xs" onBackground="neutral-weak">
                  {row.kinds.map((kind) => t(`scrapers.kinds.${kind}`)).join(" · ")}
                </Text>
              </Column>
              <Text textVariant="body-default-s" style={{ fontVariantNumeric: "tabular-nums" }}>
                {number(row.score)}
              </Text>
              <Tag
                size="s"
                tone={LEVEL_SCHEME[row.level as keyof typeof LEVEL_SCHEME] ?? "neutral"}
              >
                {t(`scrapers.levels.${row.level}`)}
              </Tag>
            </Row>
          ))
        )}
      </Column>
    </Column>
  );
}
