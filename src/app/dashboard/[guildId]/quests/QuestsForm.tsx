"use client";

import { Column, Grid, Switch, Text } from "@once-ui-system/core";
import { Section } from "@/components/dashboard/Section";
import { ToggleRow } from "@/components/dashboard/ToggleRow";
import { useT } from "@/i18n/client";
import {
  QUEST_LIMITS,
  QUEST_TYPES,
  type QuestSettings,
  type QuestType,
} from "@/lib/db/types/Community";
import { NumberField } from "../_community/NumberField";
import { useSettingsForm } from "../_community/useSettingsForm";
import { updateQuestSettings } from "./actions";

const GRID = {
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
  alignItems: "start",
} as const;

export function QuestsForm({
  guildId,
  defaultSettings,
}: {
  guildId: string;
  defaultSettings: QuestSettings;
}) {
  const t = useT();
  const { settings, update } = useSettingsForm(defaultSettings, (fd) =>
    updateQuestSettings(guildId, fd),
  );

  const toggleType = (type: QuestType) => {
    const on = settings.types.includes(type);
    // The last kind stays on: with none the bot would draw every kind anyway.
    if (on && settings.types.length === 1) return;
    update({
      types: QUEST_TYPES.filter((kind) => (kind === type ? !on : settings.types.includes(kind))),
    });
  };

  // What the streak pays on a sample day, worked out like the bot does when it pays the bonus.
  const sampleDay = Math.min(settings.streak_max_days, 6) + 1;
  const sampleValue =
    settings.bonus +
    Math.floor(
      (settings.bonus *
        Math.min(sampleDay - 1, settings.streak_max_days) *
        settings.streak_percent) /
        100,
    );

  return (
    <Column gap="24">
      <Section
        title={t("quests.general.title")}
        description={t("quests.general.description")}
        num={1}
        icon="navQuests"
        switcher={
          <Switch
            checked={settings.enabled}
            onCheckedChange={() => update({ enabled: !settings.enabled })}
          />
        }
      >
        <Grid fillWidth gap="24" style={GRID}>
          <NumberField
            id="quests-per-day"
            label={t("quests.general.perDay")}
            description={t("quests.general.perDayHint", QUEST_LIMITS.per_day)}
            value={settings.per_day}
            onChange={(value) => update({ per_day: value })}
            min={QUEST_LIMITS.per_day.min}
            max={QUEST_LIMITS.per_day.max}
          />
          <NumberField
            id="quests-reward"
            label={t("quests.general.reward")}
            description={t("quests.general.rewardHint")}
            value={settings.reward}
            onChange={(value) => update({ reward: value })}
            min={QUEST_LIMITS.reward.min}
            max={QUEST_LIMITS.reward.max}
          />
          <NumberField
            id="quests-bonus"
            label={t("quests.general.bonus")}
            description={t("quests.general.bonusHint")}
            value={settings.bonus}
            onChange={(value) => update({ bonus: value })}
            min={QUEST_LIMITS.bonus.min}
            max={QUEST_LIMITS.bonus.max}
          />
          <NumberField
            id="quests-utc"
            label={t("quests.general.utcOffset")}
            description={t("quests.general.utcOffsetHint", QUEST_LIMITS.utc_offset)}
            value={settings.utc_offset}
            onChange={(value) => update({ utc_offset: value })}
            min={QUEST_LIMITS.utc_offset.min}
            max={QUEST_LIMITS.utc_offset.max}
          />
        </Grid>
      </Section>

      <Section
        title={t("quests.types.title")}
        description={t("quests.types.description")}
        num={2}
        icon="navCommands"
      >
        <Grid
          fillWidth
          gap="16"
          style={{
            ...GRID,
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          }}
        >
          {QUEST_TYPES.map((type) => (
            <ToggleRow
              key={type}
              label={t(`quests.types.${type}`)}
              description={t(`quests.types.${type}Hint`)}
              checked={settings.types.includes(type)}
              onCheckedChange={() => toggleType(type)}
              disabled={settings.types.includes(type) && settings.types.length === 1}
            />
          ))}
        </Grid>
      </Section>

      <Section
        title={t("quests.streak.title")}
        description={t("quests.streak.description")}
        num={3}
        icon="progress"
      >
        <Grid fillWidth gap="24" style={GRID}>
          <NumberField
            id="quests-streak-percent"
            label={t("quests.streak.percent")}
            description={t("quests.streak.percentHint", QUEST_LIMITS.streak_percent)}
            value={settings.streak_percent}
            onChange={(value) => update({ streak_percent: value })}
            min={QUEST_LIMITS.streak_percent.min}
            max={QUEST_LIMITS.streak_percent.max}
          />
          <NumberField
            id="quests-streak-days"
            label={t("quests.streak.days")}
            description={t("quests.streak.daysHint", QUEST_LIMITS.streak_max_days)}
            value={settings.streak_max_days}
            onChange={(value) => update({ streak_max_days: value })}
            min={QUEST_LIMITS.streak_max_days.min}
            max={QUEST_LIMITS.streak_max_days.max}
          />
        </Grid>
        <Text textVariant="body-default-s" onBackground="neutral-weak">
          {settings.streak_percent > 0 && settings.bonus > 0
            ? t("quests.streak.example", {
                bonus: settings.bonus,
                day: sampleDay,
                value: sampleValue,
              })
            : t("quests.streak.exampleOff", { bonus: settings.bonus })}
        </Text>
      </Section>
    </Column>
  );
}
