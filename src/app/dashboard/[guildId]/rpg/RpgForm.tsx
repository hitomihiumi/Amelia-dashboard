"use client";

import { Column, Feedback, Grid, Switch } from "@once-ui-system/core";
import { Section } from "@/components/dashboard/Section";
import { useT } from "@/i18n/client";
import { RPG_LIMITS, type RpgSettings } from "@/lib/db/types/Boss";
import { NumberField } from "../_community/NumberField";
import { useSettingsForm } from "../_community/useSettingsForm";
import { updateRpgSettings } from "./actions";

const GRID = {
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
  alignItems: "start",
} as const;

export function RpgForm({
  guildId,
  defaultSettings,
}: {
  guildId: string;
  defaultSettings: RpgSettings;
}) {
  const t = useT();
  const { settings, update } = useSettingsForm(defaultSettings, (fd) =>
    updateRpgSettings(guildId, fd),
  );

  return (
    <Column gap="24">
      <Section
        title={t("rpg.general.title")}
        description={t("rpg.general.description")}
        num={1}
        icon="navRpg"
        switcher={
          <Switch
            checked={settings.enabled}
            onCheckedChange={() => update({ enabled: !settings.enabled })}
          />
        }
      >
        <Feedback
          tone="info"
          title={t("rpg.general.commandsTitle")}
          description={t("rpg.general.commandsText")}
        />
      </Section>

      <Section
        title={t("rpg.balance.title")}
        description={t("rpg.balance.description")}
        num={2}
        icon="progress"
      >
        <Grid fillWidth gap="24" style={GRID}>
          <NumberField
            id="rpg-fallback-cap"
            label={t("rpg.balance.fallbackCap")}
            description={t("rpg.balance.fallbackCapHint", RPG_LIMITS.fallback_cap)}
            value={settings.fallback_cap}
            onChange={(value) => update({ fallback_cap: value })}
            min={RPG_LIMITS.fallback_cap.min}
            max={RPG_LIMITS.fallback_cap.max}
          />
          <NumberField
            id="rpg-starter-price"
            label={t("rpg.balance.starterPrice")}
            description={t("rpg.balance.starterPriceHint")}
            value={settings.starter_price}
            onChange={(value) => update({ starter_price: value })}
            min={RPG_LIMITS.starter_price.min}
            max={RPG_LIMITS.starter_price.max}
          />
        </Grid>
      </Section>
    </Column>
  );
}
