"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Column,
  Grid,
  Input,
  Row,
  SegmentedControl,
  Switch,
  Text,
  useToast,
} from "@once-ui-system/core";
import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";
import { ChannelSelect } from "@/components/dashboard/discord/ChannelSelect";
import { ChannelPill } from "@/components/dashboard/discord/ChannelPill";
import { Section } from "@/components/dashboard/Section";
import type { ChannelPickOption } from "@/lib/discord/channel-type";
import type { GuildActionState } from "@/types/dashboard";
import {
  ALERT_THRESHOLD_LIMITS,
  ANTI_SCRAPER_MODES,
  type AntiScraperMode,
  type AntiScraperSettings,
  INACTIVE_DAYS_LIMITS,
} from "@/lib/db/types/AntiScraper";
import { useT } from "@/i18n/client";
import { updateAntiScraperSettings } from "./actions";

export function ScrapersForm({
  guildId,
  defaultSettings,
  textChannels,
}: {
  guildId: string;
  defaultSettings: AntiScraperSettings;
  textChannels: ChannelPickOption[];
}) {
  const t = useT();
  const router = useRouter();
  const { addToast } = useToast();
  const { setIsDirty, setSaveAction, setCancelAction } = useUnsavedChanges();

  const [settings, setSettings] = useState(defaultSettings);
  const [baseline, setBaseline] = useState(defaultSettings);
  // Number inputs keep what is typed; the value is checked on save.
  const [threshold, setThreshold] = useState(String(defaultSettings.alert_threshold));
  const [inactiveDays, setInactiveDays] = useState(String(defaultSettings.inactive_after_days));

  const draft = useMemo(
    () => ({
      ...settings,
      alert_threshold: Number(threshold),
      inactive_after_days: Number(inactiveDays),
    }),
    [settings, threshold, inactiveDays],
  );

  const isDirty = JSON.stringify(draft) !== JSON.stringify(baseline);
  useEffect(() => setIsDirty(isDirty), [isDirty, setIsDirty]);

  const channelOptions = useMemo(
    () =>
      textChannels.map((channel) => ({
        label: <ChannelPill channel={channel} />,
        value: channel.id,
      })),
    [textChannels],
  );

  const handleSave = useCallback(async () => {
    const fd = new FormData();
    fd.set("settings", JSON.stringify(draft));
    const result: GuildActionState = await updateAntiScraperSettings(guildId, fd);

    if (result?.ok) {
      setBaseline(draft);
      addToast({ variant: "success", message: t("scrapers.guild.general.saved") });
      router.refresh();
    } else {
      addToast({
        variant: "danger",
        message: result?.error || t("scrapers.guild.errors.saveFailed"),
      });
    }
  }, [draft, guildId, addToast, router, t]);

  const handleCancel = useCallback(() => {
    setSettings(baseline);
    setThreshold(String(baseline.alert_threshold));
    setInactiveDays(String(baseline.inactive_after_days));
  }, [baseline]);

  useEffect(() => {
    setSaveAction(handleSave);
    setCancelAction(handleCancel);
    return () => {
      setSaveAction(null);
      setCancelAction(null);
    };
  }, [handleSave, handleCancel, setSaveAction, setCancelAction]);

  const update = (patch: Partial<AntiScraperSettings>) =>
    setSettings((prev) => ({ ...prev, ...patch }));

  return (
    <Section
      title={t("scrapers.guild.general.title")}
      description={t("scrapers.guild.general.description")}
      span="full"
      num={1}
      icon="navScrapers"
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
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          alignItems: "start",
        }}
      >
        <Column gap="16" minWidth={0}>
          <Column gap="8">
            <Text textVariant="label-default-s">{t("scrapers.guild.general.mode")}</Text>
            <SegmentedControl
              fillWidth={false}
              aria-label={t("scrapers.guild.general.mode")}
              value={settings.mode}
              onValueChange={(value) => update({ mode: value as AntiScraperMode })}
              buttons={ANTI_SCRAPER_MODES.map((mode) => ({
                value: mode,
                label: t(`scrapers.guild.general.modes.${mode}`),
              }))}
            />
          </Column>

          <ChannelSelect
            fillWidth
            id="anti-scraper-channel"
            label={t("scrapers.guild.general.alertChannel")}
            description={t("scrapers.guild.general.alertChannelHint")}
            options={channelOptions}
            selectedChannel={settings.alert_channel ?? ""}
            setSelectedChannel={(value) => update({ alert_channel: (value as string) || null })}
          />

          <Column gap="8">
            <Row gap="12" vertical="center">
              <Switch
                checked={settings.share_to_global}
                onCheckedChange={() => update({ share_to_global: !settings.share_to_global })}
              />
              <Text textVariant="label-default-s">{t("scrapers.guild.general.share")}</Text>
            </Row>
            <Text textVariant="body-default-xs" onBackground="neutral-weak">
              {t("scrapers.guild.general.shareHint")}
            </Text>
          </Column>
        </Column>

        <Column gap="16" minWidth={0}>
          <Input
            id="anti-scraper-threshold"
            type="number"
            label={t("scrapers.guild.general.threshold")}
            description={t("scrapers.guild.general.thresholdHint", ALERT_THRESHOLD_LIMITS)}
            min={ALERT_THRESHOLD_LIMITS.min}
            max={ALERT_THRESHOLD_LIMITS.max}
            value={threshold}
            onChange={(event) => setThreshold(event.target.value)}
          />
          <Input
            id="anti-scraper-inactive"
            type="number"
            label={t("scrapers.guild.general.inactiveDays")}
            description={t("scrapers.guild.general.inactiveDaysHint", INACTIVE_DAYS_LIMITS)}
            min={INACTIVE_DAYS_LIMITS.min}
            max={INACTIVE_DAYS_LIMITS.max}
            value={inactiveDays}
            onChange={(event) => setInactiveDays(event.target.value)}
          />
          <Text textVariant="body-default-xs" onBackground="neutral-weak">
            {t("scrapers.guild.general.applies")}
          </Text>
        </Column>
      </Grid>
    </Section>
  );
}
