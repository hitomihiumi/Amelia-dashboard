import { Column, Grid, StatTile, type StatTileDelta, StatTiles } from "@once-ui-system/core";
import { BarChart, BreakdownList } from "@once-ui-system/core/data";
import React from "react";
import { AdminCard } from "@/components/admin/AdminPage";
import { LOCALE_META } from "@/i18n/config";
import { getFormatters, getLocale, getT } from "@/i18n/server";
import type { MessageKey } from "@/i18n/messages";
import type { GuildStatistics, TopMember } from "@/lib/dashboard/statistics";
import { formatDuration } from "@/lib/profile/format";

// A length, not a number: Once UI reads numbers as spacing tokens (20 would be 20px).
const CHART_HEIGHT = "20rem";

export async function StatisticsView({ statistics }: { statistics: GuildStatistics }) {
  const t = await getT();
  const { number, date } = await getFormatters();
  const locale = LOCALE_META[await getLocale()].tag;
  const { daily, totals, previous, members } = statistics;

  const units = {
    day: t("profile.overview.units.day"),
    hour: t("profile.overview.units.hour"),
    minute: t("profile.overview.units.minute"),
    second: t("profile.overview.units.second"),
  };

  /** Change to the previous period; `lessIsBetter` turns the colours around. */
  const delta = (
    current: number,
    before: number | undefined,
    lessIsBetter = false,
  ): StatTileDelta | undefined => {
    if (!before) return undefined;
    const change = (current - before) / before;
    const good = lessIsBetter ? change < 0 : change > 0;

    return {
      label: t("statistics.delta", {
        change: number(change, {
          style: "percent",
          maximumFractionDigits: 0,
          signDisplay: "exceptZero",
        }),
      }),
      direction: change === 0 ? undefined : change > 0 ? "up" : "down",
      tone: change === 0 ? "neutral" : good ? "success" : "danger",
    };
  };

  const rows = daily.map((point) => ({
    label: date(point.day, { day: "numeric", month: "short", timeZone: "UTC" }),
    messages: point.messages,
    commands: point.commands,
    components: point.components,
    joins: point.joins,
    leaves: point.leaves,
  }));

  const net = totals.joins - totals.leaves;
  const name = (member: TopMember) =>
    member.identity?.name ?? t("statistics.unknownMember", { id: member.userId });

  const charts = {
    xKey: "label",
    data: rows,
    locale,
    height: CHART_HEIGHT,
    barWidth: "fill",
  } as const;

  return (
    <Column fillWidth gap="24">
      <StatTiles columns={3}>
        <StatTile
          label={t("statistics.tiles.members")}
          value={number(statistics.memberCount)}
          hint={t("statistics.tiles.membersHint", { count: number(members.tracked) })}
        />
        <StatTile
          label={t("statistics.tiles.messages")}
          value={number(totals.messages)}
          delta={delta(totals.messages, previous?.messages)}
        />
        <StatTile
          label={t("statistics.tiles.commands")}
          value={number(totals.commands)}
          delta={delta(totals.commands, previous?.commands)}
        />
        <StatTile
          label={t("statistics.tiles.components")}
          value={number(totals.components)}
          delta={delta(totals.components, previous?.components)}
        />
        <StatTile
          label={t("statistics.tiles.flow")}
          value={`+${number(totals.joins)} / −${number(totals.leaves)}`}
          hint={t("statistics.tiles.flowHint", {
            change: number(net, { signDisplay: "exceptZero" }),
          })}
        />
        <StatTile
          label={t("statistics.tiles.cases")}
          value={number(statistics.cases)}
          delta={delta(statistics.cases, previous?.cases, true)}
        />
      </StatTiles>

      <BarChart
        {...charts}
        title={t("statistics.charts.messages")}
        series={{ key: "messages", label: t("statistics.tiles.messages"), color: "blue" }}
        legend={{ display: false }}
      />

      <Grid fillWidth columns="2" gap="16" m={{ columns: "1" }}>
        <BarChart
          {...charts}
          title={t("statistics.charts.commands")}
          stack
          series={[
            { key: "commands", label: t("statistics.charts.commandsSeries"), color: "violet" },
            { key: "components", label: t("statistics.charts.componentsSeries"), color: "aqua" },
          ]}
        />
        <BarChart
          {...charts}
          title={t("statistics.charts.members")}
          series={[
            { key: "joins", label: t("statistics.charts.joins"), color: "green" },
            { key: "leaves", label: t("statistics.charts.leaves"), color: "red" },
          ]}
        />
      </Grid>

      <Grid fillWidth columns="2" gap="16" m={{ columns: "1" }}>
        <AdminCard>
          <BreakdownList
            title={t("statistics.lists.commands")}
            emptyState={t("statistics.lists.noCommands")}
            locale={locale}
            data={statistics.topCommands.map((command) => ({
              label: `/${command.name}`,
              value: command.count,
            }))}
          />
        </AdminCard>
        <AdminCard>
          <BreakdownList
            title={t("statistics.lists.cases")}
            emptyState={t("statistics.lists.noCases")}
            locale={locale}
            showShare
            data={statistics.casesByType.map((item) => ({
              label: t(`moderation.punishments.${item.type}` as MessageKey),
              value: item.count,
            }))}
          />
        </AdminCard>
      </Grid>

      <StatTiles columns={3}>
        <StatTile
          label={t("statistics.tiles.coins")}
          value={number(members.coins)}
          hint={t("statistics.tiles.allTime")}
        />
        <StatTile
          label={t("statistics.tiles.voice")}
          value={formatDuration(members.voiceTime, units)}
          hint={t("statistics.tiles.allTime")}
        />
        <StatTile
          label={t("statistics.tiles.level")}
          value={number(members.averageLevel, { maximumFractionDigits: 1 })}
          hint={t("statistics.tiles.allTime")}
        />
      </StatTiles>

      <Grid fillWidth columns="2" gap="16" m={{ columns: "1" }}>
        <AdminCard>
          <BreakdownList
            title={t("statistics.lists.topXp")}
            emptyState={t("statistics.lists.noMembers")}
            locale={locale}
            data={statistics.topXp.map((member) => ({ label: name(member), value: member.value }))}
          />
        </AdminCard>
        <AdminCard>
          <BreakdownList
            title={t("statistics.lists.topVoice")}
            emptyState={t("statistics.lists.noMembers")}
            locale={locale}
            // BreakdownList writes numbers, and a function cannot cross to the client: hours.
            valueFormat={{ style: "unit", unit: "hour", maximumFractionDigits: 1 }}
            data={statistics.topVoice.map((member) => ({
              label: name(member),
              value: member.value / 3_600_000,
            }))}
          />
        </AdminCard>
      </Grid>
    </Column>
  );
}
