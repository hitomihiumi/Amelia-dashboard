"use client";

import { Column, Grid, Switch, Text } from "@once-ui-system/core";
import { useMemo } from "react";
import { ChannelPill } from "@/components/dashboard/discord/ChannelPill";
import { ChannelSelect } from "@/components/dashboard/discord/ChannelSelect";
import { RolePill } from "@/components/dashboard/discord/RolePill";
import { RoleSelect } from "@/components/dashboard/discord/RoleSelect";
import { Section } from "@/components/dashboard/Section";
import { useT } from "@/i18n/client";
import { MARRIAGE_LIMITS, type MarriageSettings } from "@/lib/db/types/Community";
import type { ChannelPickOption } from "@/lib/discord/channel-type";
import type { DiscordRole } from "@/lib/discord/role-style";
import { NumberField } from "../_community/NumberField";
import { useSettingsForm } from "../_community/useSettingsForm";
import { updateMarriageSettings } from "./actions";

export function MarriageForm({
  guildId,
  defaultSettings,
  textChannels,
  roles,
}: {
  guildId: string;
  defaultSettings: MarriageSettings;
  textChannels: ChannelPickOption[];
  roles: DiscordRole[];
}) {
  const t = useT();
  const { settings, update } = useSettingsForm(defaultSettings, (fd) =>
    updateMarriageSettings(guildId, fd),
  );

  const channelOptions = useMemo(
    () => [
      { label: t("common.state.none"), value: "" },
      ...textChannels.map((channel) => ({
        label: <ChannelPill channel={channel} />,
        value: channel.id,
      })),
    ],
    [textChannels, t],
  );
  const roleOptions = useMemo(
    () => [
      { label: t("common.state.none"), value: "" },
      ...roles.map((role) => ({
        label: <RolePill roleColor={role.color} label={role.name} />,
        value: role.id,
      })),
    ],
    [roles, t],
  );

  return (
    <Column gap="24">
      <Section
        title={t("marriage.general.title")}
        description={t("marriage.general.description")}
        num={1}
        icon="navMarriage"
        switcher={
          <Switch
            checked={settings.enabled}
            onCheckedChange={() => update({ enabled: !settings.enabled })}
          />
        }
      >
        <Grid
          fillWidth
          gap="24"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
            alignItems: "start",
          }}
        >
          <NumberField
            id="marriage-cost"
            label={t("marriage.general.cost")}
            description={t("marriage.general.costHint")}
            value={settings.cost}
            onChange={(value) => update({ cost: value })}
            min={MARRIAGE_LIMITS.cost.min}
            max={MARRIAGE_LIMITS.cost.max}
          />
          <NumberField
            id="marriage-divorce-cost"
            label={t("marriage.general.divorceCost")}
            description={t("marriage.general.divorceCostHint")}
            value={settings.divorce_cost}
            onChange={(value) => update({ divorce_cost: value })}
            min={MARRIAGE_LIMITS.cost.min}
            max={MARRIAGE_LIMITS.cost.max}
          />
        </Grid>
      </Section>

      <Section
        title={t("marriage.social.title")}
        description={t("marriage.social.description")}
        num={2}
        icon="navGeneral"
      >
        <Grid
          fillWidth
          gap="24"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
            alignItems: "start",
          }}
        >
          <Column gap="4" minWidth={0}>
            <RoleSelect
              fillWidth
              id="marriage-role"
              label={t("marriage.social.role")}
              options={roleOptions}
              selectedRole={settings.role_id ?? ""}
              setSelectedRole={(value) => update({ role_id: (value as string) || null })}
            />
            <Column paddingX="4">
              <Text textVariant="body-default-xs" onBackground="neutral-weak">
                {t("marriage.social.roleHint")}
              </Text>
            </Column>
          </Column>
          <Column gap="4" minWidth={0}>
            <ChannelSelect
              fillWidth
              id="marriage-channel"
              label={t("marriage.social.channel")}
              options={channelOptions}
              selectedChannel={settings.announce_channel ?? ""}
              setSelectedChannel={(value) =>
                update({ announce_channel: (value as string) || null })
              }
            />
            <Column paddingX="4">
              <Text textVariant="body-default-xs" onBackground="neutral-weak">
                {t("marriage.social.channelHint")}
              </Text>
            </Column>
          </Column>
        </Grid>
      </Section>
    </Column>
  );
}
