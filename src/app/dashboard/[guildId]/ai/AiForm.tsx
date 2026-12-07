"use client";

import { ToggleRow } from "@/components/dashboard/ToggleRow";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Column,
  Feedback,
  Grid,
  NumberInput,
  Row,
  Text,
  useToast,
  Switch,
} from "@once-ui-system/core";
import { useRouter } from "next/navigation";
import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";
import { ChannelSelect } from "@/components/dashboard/discord/ChannelSelect";
import { ChannelPill } from "@/components/dashboard/discord/ChannelPill";
import { RolePill } from "@/components/dashboard/discord/RolePill";
import { RoleSelect } from "@/components/dashboard/discord/RoleSelect";
import type { DiscordRole } from "@/lib/discord/role-style";
import { Section } from "@/components/dashboard/Section";
import { SectionGrid } from "@/components/layout/SectionGrid";
import type { ChannelPickOption } from "@/lib/discord/channel-type";
import type { GuildActionState } from "@/types/dashboard";
import type { AiLimits, AiOptions, AiSettings } from "@/lib/db/types";
import { limitBounds } from "@/lib/db/types";
import { useT } from "@/i18n/client";
import { clearAiMemories, updateAiSettings } from "./actions";
import { ConfirmIconButton } from "@/components/dashboard/ConfirmIconButton";

const LIMIT_FIELDS = ["user_per_minute", "user_per_day", "guild_per_day"] as const;
const OPTION_KEYS = [
  "short_term",
  "long_term",
  "images",
  "code",
  "actions",
  "moods",
] as const satisfies (keyof AiOptions)[];

export function AiForm({
  guildId,
  defaultSettings,
  textChannels,
  roles,
  caps,
  memoryCount,
}: {
  guildId: string;
  defaultSettings: AiSettings;
  textChannels: ChannelPickOption[];
  roles: DiscordRole[];
  /** Highest limits the bot's administrators let a server set. */
  caps: AiLimits;
  /** Notes the AI keeps about members of the server. */
  memoryCount: number;
}) {
  const bounds = limitBounds(caps);
  const t = useT();
  const router = useRouter();
  const { addToast } = useToast();
  const { setIsDirty, setSaveAction, setCancelAction } = useUnsavedChanges();

  const [ai, setAi] = useState(defaultSettings);
  const [baseline, setBaseline] = useState(defaultSettings);

  const isDirty = useMemo(() => JSON.stringify(ai) !== JSON.stringify(baseline), [ai, baseline]);

  useEffect(() => {
    setIsDirty(isDirty);
  }, [isDirty, setIsDirty]);

  const channelOptions = useMemo(
    () =>
      textChannels.map((channel) => ({
        label: <ChannelPill channel={channel} />,
        value: channel.id,
      })),
    [textChannels],
  );

  const roleOptions = useMemo(
    () =>
      roles.map((role) => ({
        label: <RolePill roleColor={role.color} label={role.name} />,
        value: role.id,
      })),
    [roles],
  );

  const handleSave = useCallback(async () => {
    const fd = new FormData();
    fd.set("ai", JSON.stringify(ai));

    const result: GuildActionState = await updateAiSettings(guildId, fd);

    if (result?.ok) {
      setBaseline(ai);
      addToast({ message: t("ai.saved"), variant: "success" });
      router.refresh();
    } else {
      addToast({ message: result?.error || t("ai.errors.saveFailed"), variant: "danger" });
    }
  }, [guildId, ai, router, addToast, t]);

  const handleCancel = useCallback(() => setAi(baseline), [baseline]);

  useEffect(() => {
    setSaveAction(handleSave);
    setCancelAction(handleCancel);
    return () => {
      setSaveAction(null);
      setCancelAction(null);
    };
  }, [handleSave, handleCancel, setSaveAction, setCancelAction]);

  const update = (patch: Partial<AiSettings>) => setAi((prev) => ({ ...prev, ...patch }));

  const updateLimit = (field: keyof AiLimits, value: number) => {
    setAi((prev) => ({
      ...prev,
      limits: { ...prev.limits, [field]: Number(value) || 0 },
    }));
  };

  const toggleOption = (key: keyof AiOptions) =>
    setAi((prev) => ({ ...prev, options: { ...prev.options, [key]: !prev.options[key] } }));

  // Wiping the notes is not a setting: it happens at once and is not part of the unsaved bar.
  const handleClearMemories = async () => {
    const result: GuildActionState = await clearAiMemories(guildId);
    if (result?.ok) {
      addToast({ message: t("ai.memory.cleared"), variant: "success" });
      router.refresh();
    } else {
      addToast({ message: result?.error || t("ai.errors.saveFailed"), variant: "danger" });
    }
  };

  const limitInvalid = (field: keyof AiLimits) => {
    const { min, max } = bounds[field];
    const value = ai.limits[field];
    return !Number.isInteger(value) || value < min || value > max;
  };

  return (
    <SectionGrid>
      <Section
        title={t("ai.general.title")}
        description={t("ai.general.description")}
        span="full"
        num={1}
        icon="navAi"
        premium
        switcher={
          <Switch checked={ai.enabled} onCheckedChange={() => update({ enabled: !ai.enabled })} />
        }
      >
        <Grid
          fillWidth
          gap="24"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
            alignItems: "start",
          }}
        >
          <Column gap="16" minWidth={0}>
            <ChannelSelect
              fillWidth
              multiple
              id="ai-channels"
              label={t("ai.general.channels")}
              description={t("ai.general.channelsHint")}
              options={channelOptions}
              selectedChannel={ai.channels}
              setSelectedChannel={(value) => update({ channels: value as string[] })}
            />

            <ChannelSelect
              fillWidth
              multiple
              id="ai-ignore-channels"
              label={t("ai.general.ignoredChannels")}
              description={t("ai.general.ignoredChannelsHint")}
              options={channelOptions}
              selectedChannel={ai.ignore_channels}
              setSelectedChannel={(value) => update({ ignore_channels: value as string[] })}
            />
          </Column>

          <Column gap="16" minWidth={0}>
            <Feedback
              tone="info"
              title={t("ai.general.triggersTitle")}
              description={t("ai.general.triggersText")}
            />
            <Feedback
              tone="warning"
              title={t("ai.general.privacyTitle")}
              description={t("ai.general.privacyText")}
            />
          </Column>
        </Grid>
      </Section>

      <Section
        title={t("ai.roles.title")}
        description={t("ai.roles.description")}
        num={2}
        icon="navAi"
      >
        <Column gap="16" fillWidth>
          <RoleSelect
            fillWidth
            multiple
            id="ai-roles-allow"
            label={t("ai.roles.allow")}
            description={t("ai.roles.allowHint")}
            options={roleOptions}
            selectedRole={ai.roles_allow}
            setSelectedRole={(value) => update({ roles_allow: value as string[] })}
          />
          <RoleSelect
            fillWidth
            multiple
            id="ai-roles-deny"
            label={t("ai.roles.deny")}
            description={t("ai.roles.denyHint")}
            options={roleOptions}
            selectedRole={ai.roles_deny}
            setSelectedRole={(value) => update({ roles_deny: value as string[] })}
          />
          <Text textVariant="body-default-s" onBackground="neutral-weak">
            {t("ai.roles.note")}
          </Text>
        </Column>
      </Section>

      <Section
        title={t("ai.limits.title")}
        description={t("ai.limits.description")}
        num={3}
        icon="navAi"
      >
        <Column gap="16" fillWidth>
          <Grid
            fillWidth
            gap="16"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
              alignItems: "start",
            }}
          >
            {LIMIT_FIELDS.map((field) => {
              const { min, max } = bounds[field];
              return (
                <NumberInput
                  key={field}
                  id={`ai-limit-${field}`}
                  label={t(`ai.limits.${field}`)}
                  value={ai.limits[field]}
                  min={min}
                  max={max}
                  error={limitInvalid(field)}
                  errorMessage={
                    limitInvalid(field) ? t("ai.limits.range", { min, max }) : undefined
                  }
                  onValueChange={(value: number) => updateLimit(field, value)}
                />
              );
            })}
          </Grid>
          <Text textVariant="body-default-s" onBackground="neutral-weak">
            {t("ai.limits.note")}
          </Text>
        </Column>
      </Section>

      <Section
        title={t("ai.memory.title")}
        description={t("ai.memory.description")}
        span="full"
        num={4}
        icon="navAi"
      >
        <Column gap="16" fillWidth>
          {OPTION_KEYS.map((key) => (
            <ToggleRow
              key={key}
              label={t(`ai.memory.${key}`)}
              description={t(`ai.memory.${key}Hint`)}
              checked={ai.options[key]}
              onCheckedChange={() => toggleOption(key)}
            />
          ))}

          <Row fillWidth gap="12" vertical="center" wrap>
            <Text textVariant="body-default-s" onBackground="neutral-weak">
              {t("ai.memory.stored", { count: memoryCount })}
            </Text>
            {memoryCount > 0 && (
              <ConfirmIconButton
                variant="confirm"
                tooltip={t("ai.memory.clear")}
                confirmMessage={t("ai.memory.clearConfirm")}
                onConfirm={handleClearMemories}
              />
            )}
          </Row>
        </Column>
      </Section>
    </SectionGrid>
  );
}
