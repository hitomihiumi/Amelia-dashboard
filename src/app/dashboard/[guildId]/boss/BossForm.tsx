"use client";

import { Button, Column, Feedback, Grid, Row, Switch, Text } from "@once-ui-system/core";
import { useMemo } from "react";
import { ChannelPill } from "@/components/dashboard/discord/ChannelPill";
import { ChannelSelect } from "@/components/dashboard/discord/ChannelSelect";
import { RolePill } from "@/components/dashboard/discord/RolePill";
import { RoleSelect } from "@/components/dashboard/discord/RoleSelect";
import { Section } from "@/components/dashboard/Section";
import { useT } from "@/i18n/client";
import { BOSS_LIMITS, type BossSettings } from "@/lib/db/types/Boss";
import type { ChannelPickOption } from "@/lib/discord/channel-type";
import type { DiscordRole } from "@/lib/discord/role-style";
import { NumberField } from "../_community/NumberField";
import { useSettingsForm } from "../_community/useSettingsForm";
import { updateBossSettings } from "./actions";

const GRID = {
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
  alignItems: "start",
} as const;

const WIDE = {
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
  alignItems: "start",
} as const;

const DAYS = [1, 2, 3, 4, 5, 6, 0] as const;

export function BossForm({
  guildId,
  defaultSettings,
  rpgEnabled,
  textChannels,
  roles,
}: {
  guildId: string;
  defaultSettings: BossSettings;
  rpgEnabled: boolean;
  textChannels: ChannelPickOption[];
  roles: DiscordRole[];
}) {
  const t = useT();
  const { settings, update } = useSettingsForm(defaultSettings, (fd) =>
    updateBossSettings(guildId, fd),
  );

  const channelOptions = useMemo(
    () => textChannels.map((channel) => ({ label: <ChannelPill channel={channel} />, value: channel.id })),
    [textChannels],
  );
  const optionalChannels = useMemo(
    () => [{ label: t("common.state.none"), value: "" }, ...channelOptions],
    [channelOptions, t],
  );
  const roleOptions = useMemo(
    () => roles.map((role) => ({ label: <RolePill roleColor={role.color} label={role.name} />, value: role.id })),
    [roles],
  );
  const optionalRoles = useMemo(
    () => [{ label: t("common.state.none"), value: "" }, ...roleOptions],
    [roleOptions, t],
  );

  const toggleDay = (day: number) => {
    const on = settings.schedule_days.includes(day);
    update({
      schedule_days: DAYS.filter((d) => (d === day ? !on : settings.schedule_days.includes(d))).sort(
        (a, b) => a - b,
      ),
    });
  };

  const shares =
    settings.share_proportional + settings.share_top3 + settings.share_last_hit + settings.share_equal;
  const l = BOSS_LIMITS;

  return (
    <Column gap="24">
      <Section
        title={t("boss.general.title")}
        description={t("boss.general.description")}
        num={1}
        icon="navBoss"
        switcher={
          <Switch
            checked={settings.enabled}
            onCheckedChange={() => update({ enabled: !settings.enabled })}
          />
        }
      >
        {!rpgEnabled && (
          <Feedback
            tone="warning"
            title={t("boss.general.rpgOffTitle")}
            description={t("boss.general.rpgOffText")}
          />
        )}
        <Grid fillWidth gap="24" style={WIDE}>
          <Column gap="4" minWidth={0}>
            <ChannelSelect
              fillWidth
              id="boss-channel"
              label={t("boss.general.channel")}
              options={optionalChannels}
              selectedChannel={settings.announce_channel ?? ""}
              setSelectedChannel={(value) => update({ announce_channel: (value as string) || null })}
            />
            <Column paddingX="4">
              <Text textVariant="body-default-xs" onBackground="neutral-weak">
                {t("boss.general.channelHint")}
              </Text>
            </Column>
          </Column>
          <Column gap="4" minWidth={0}>
            <RoleSelect
              fillWidth
              id="boss-ping-role"
              label={t("boss.general.pingRole")}
              options={optionalRoles}
              selectedRole={settings.ping_role ?? ""}
              setSelectedRole={(value) => update({ ping_role: (value as string) || null })}
            />
            <Column paddingX="4">
              <Text textVariant="body-default-xs" onBackground="neutral-weak">
                {t("boss.general.pingRoleHint")}
              </Text>
            </Column>
          </Column>
        </Grid>
        <NumberField
          id="boss-duration"
          label={t("boss.general.duration")}
          description={t("boss.general.durationHint", l.duration_hours)}
          value={settings.duration_hours}
          onChange={(value) => update({ duration_hours: value })}
          min={l.duration_hours.min}
          max={l.duration_hours.max}
        />
      </Section>

      <Section
        title={t("boss.schedule.title")}
        description={t("boss.schedule.description")}
        num={2}
        icon="navTransfers"
      >
        <Column gap="8">
          <Text textVariant="label-default-s">{t("boss.schedule.days")}</Text>
          <Row gap="8" wrap>
            {DAYS.map((day) => (
              <Button
                key={day}
                size="s"
                variant={settings.schedule_days.includes(day) ? "primary" : "secondary"}
                onClick={() => toggleDay(day)}
              >
                {t(`boss.schedule.day${day}`)}
              </Button>
            ))}
          </Row>
          <Text textVariant="body-default-xs" onBackground="neutral-weak">
            {settings.schedule_days.length === 0
              ? t("boss.schedule.noDays")
              : t("boss.schedule.daysHint")}
          </Text>
        </Column>
        <Grid fillWidth gap="24" style={GRID}>
          <NumberField
            id="boss-hour"
            label={t("boss.schedule.hour")}
            description={t("boss.schedule.hourHint", l.schedule_hour)}
            value={settings.schedule_hour}
            onChange={(value) => update({ schedule_hour: value })}
            min={l.schedule_hour.min}
            max={l.schedule_hour.max}
          />
          <NumberField
            id="boss-utc"
            label={t("boss.schedule.utcOffset")}
            description={t("boss.schedule.utcOffsetHint", l.utc_offset)}
            value={settings.utc_offset}
            onChange={(value) => update({ utc_offset: value })}
            min={l.utc_offset.min}
            max={l.utc_offset.max}
          />
        </Grid>
      </Section>

      <Section
        title={t("boss.counting.title")}
        description={t("boss.counting.description")}
        num={3}
        icon="navModeration"
      >
        <Grid fillWidth gap="24" style={WIDE}>
          <ChannelSelect
            fillWidth
            multiple
            id="boss-channels-whitelist"
            label={t("boss.counting.whitelist")}
            description={t("boss.counting.whitelistHint")}
            options={channelOptions}
            selectedChannel={settings.channels_whitelist}
            setSelectedChannel={(value) => update({ channels_whitelist: value as string[] })}
          />
          <ChannelSelect
            fillWidth
            multiple
            id="boss-channels-blacklist"
            label={t("boss.counting.blacklist")}
            description={t("boss.counting.blacklistHint")}
            options={channelOptions}
            selectedChannel={settings.channels_blacklist}
            setSelectedChannel={(value) => update({ channels_blacklist: value as string[] })}
          />
          <RoleSelect
            fillWidth
            multiple
            id="boss-roles-blacklist"
            label={t("boss.counting.rolesBlacklist")}
            description={t("boss.counting.rolesBlacklistHint")}
            options={roleOptions}
            selectedRole={settings.roles_blacklist}
            setSelectedRole={(value) => update({ roles_blacklist: value as string[] })}
          />
        </Grid>
        <Grid fillWidth gap="24" style={GRID}>
          <NumberField
            id="boss-cooldown"
            label={t("boss.counting.cooldown")}
            description={t("boss.counting.cooldownHint", l.cooldown_s)}
            value={settings.cooldown_s}
            onChange={(value) => update({ cooldown_s: value })}
            min={l.cooldown_s.min}
            max={l.cooldown_s.max}
          />
          <NumberField
            id="boss-min-length"
            label={t("boss.counting.minLength")}
            description={t("boss.counting.minLengthHint", l.min_length)}
            value={settings.min_length}
            onChange={(value) => update({ min_length: value })}
            min={l.min_length.min}
            max={l.min_length.max}
          />
          <NumberField
            id="boss-cap"
            label={t("boss.counting.cap")}
            description={t("boss.counting.capHint", l.contribution_cap_percent)}
            value={settings.contribution_cap_percent}
            onChange={(value) => update({ contribution_cap_percent: value })}
            min={l.contribution_cap_percent.min}
            max={l.contribution_cap_percent.max}
          />
        </Grid>
      </Section>

      <Section
        title={t("boss.rewards.title")}
        description={t("boss.rewards.description")}
        num={4}
        icon="navEconomy"
      >
        <Grid fillWidth gap="24" style={GRID}>
          <NumberField
            id="boss-share-proportional"
            label={t("boss.rewards.proportional")}
            description={t("boss.rewards.proportionalHint")}
            value={settings.share_proportional}
            onChange={(value) => update({ share_proportional: value })}
            min={l.share.min}
            max={l.share.max}
          />
          <NumberField
            id="boss-share-top3"
            label={t("boss.rewards.top3")}
            description={t("boss.rewards.top3Hint")}
            value={settings.share_top3}
            onChange={(value) => update({ share_top3: value })}
            min={l.share.min}
            max={l.share.max}
          />
          <NumberField
            id="boss-share-last"
            label={t("boss.rewards.lastHit")}
            description={t("boss.rewards.lastHitHint")}
            value={settings.share_last_hit}
            onChange={(value) => update({ share_last_hit: value })}
            min={l.share.min}
            max={l.share.max}
          />
          <NumberField
            id="boss-share-equal"
            label={t("boss.rewards.equal")}
            description={t("boss.rewards.equalHint")}
            value={settings.share_equal}
            onChange={(value) => update({ share_equal: value })}
            min={l.share.min}
            max={l.share.max}
          />
        </Grid>
        <Feedback
          tone={shares === 100 ? "success" : "danger"}
          title={t("boss.rewards.sum", { sum: shares })}
          description={shares === 100 ? t("boss.rewards.sumOk") : t("boss.rewards.sumBad")}
        />
        <Grid fillWidth gap="24" style={GRID}>
          <NumberField
            id="boss-escape"
            label={t("boss.rewards.escape")}
            description={t("boss.rewards.escapeHint")}
            value={settings.escape_percent}
            onChange={(value) => update({ escape_percent: value })}
            min={l.escape_percent.min}
            max={l.escape_percent.max}
          />
          <NumberField
            id="boss-participation"
            label={t("boss.rewards.participation")}
            description={t("boss.rewards.participationHint")}
            value={settings.participation_permille}
            onChange={(value) => update({ participation_permille: value })}
            min={l.participation_permille.min}
            max={l.participation_permille.max}
          />
        </Grid>
      </Section>

      <Section
        title={t("boss.role.title")}
        description={t("boss.role.description")}
        num={5}
        icon="navGeneral"
      >
        <Grid fillWidth gap="24" style={WIDE}>
          <Column gap="4" minWidth={0}>
            <RoleSelect
              fillWidth
              id="boss-reward-role"
              label={t("boss.role.role")}
              options={optionalRoles}
              selectedRole={settings.role_id ?? ""}
              setSelectedRole={(value) => update({ role_id: (value as string) || null })}
            />
            <Column paddingX="4">
              <Text textVariant="body-default-xs" onBackground="neutral-weak">
                {t("boss.role.roleHint")}
              </Text>
            </Column>
          </Column>
          <NumberField
            id="boss-role-days"
            label={t("boss.role.days")}
            description={t("boss.role.daysHint", l.role_days)}
            value={settings.role_days}
            onChange={(value) => update({ role_days: value })}
            min={l.role_days.min}
            max={l.role_days.max}
          />
        </Grid>
      </Section>

      <Section
        title={t("boss.display.title")}
        description={t("boss.display.description")}
        num={6}
        icon="progress"
      >
        <NumberField
          id="boss-update"
          label={t("boss.display.interval")}
          description={t("boss.display.intervalHint", l.update_interval_s)}
          value={settings.update_interval_s}
          onChange={(value) => update({ update_interval_s: value })}
          min={l.update_interval_s.min}
          max={l.update_interval_s.max}
        />
      </Section>
    </Column>
  );
}
