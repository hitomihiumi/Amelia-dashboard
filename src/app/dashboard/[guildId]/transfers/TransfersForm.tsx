"use client";

import { Column, Grid, Switch } from "@once-ui-system/core";
import { Section } from "@/components/dashboard/Section";
import { useT } from "@/i18n/client";
import { TRANSFER_LIMITS, type TransferSettings } from "@/lib/db/types/Community";
import { NumberField } from "../_community/NumberField";
import { useSettingsForm } from "../_community/useSettingsForm";
import { updateTransferSettings } from "./actions";

export function TransfersForm({
  guildId,
  defaultSettings,
}: {
  guildId: string;
  defaultSettings: TransferSettings;
}) {
  const t = useT();
  const { settings, update } = useSettingsForm(defaultSettings, (fd) =>
    updateTransferSettings(guildId, fd),
  );

  return (
    <Column gap="24">
      <Section
        title={t("transfers.general.title")}
        description={t("transfers.general.description")}
        num={1}
        icon="navTransfers"
        switcher={
          <Switch
            checked={settings.enabled}
            onCheckedChange={() => update({ enabled: !settings.enabled })}
          />
        }
      />

      <Section
        title={t("transfers.limits.title")}
        description={t("transfers.limits.description")}
        num={2}
        icon="navEconomy"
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
            id="transfers-min"
            label={t("transfers.limits.min")}
            description={t("transfers.limits.minHint", TRANSFER_LIMITS.amount)}
            value={settings.min_amount}
            onChange={(value) => update({ min_amount: value })}
            min={TRANSFER_LIMITS.amount.min}
            max={TRANSFER_LIMITS.amount.max}
          />
          <NumberField
            id="transfers-max"
            label={t("transfers.limits.max")}
            description={t("transfers.limits.maxHint")}
            value={settings.max_amount}
            onChange={(value) => update({ max_amount: value })}
            min={0}
            max={TRANSFER_LIMITS.amount.max}
          />
          <NumberField
            id="transfers-daily"
            label={t("transfers.limits.daily")}
            description={t("transfers.limits.dailyHint")}
            value={settings.daily_limit}
            onChange={(value) => update({ daily_limit: value })}
            min={0}
            max={TRANSFER_LIMITS.amount.max}
          />
          <NumberField
            id="transfers-fee"
            label={t("transfers.limits.fee")}
            description={t("transfers.limits.feeHint", TRANSFER_LIMITS.fee_percent)}
            value={settings.fee_percent}
            onChange={(value) => update({ fee_percent: value })}
            min={TRANSFER_LIMITS.fee_percent.min}
            max={TRANSFER_LIMITS.fee_percent.max}
          />
        </Grid>
      </Section>
    </Column>
  );
}
