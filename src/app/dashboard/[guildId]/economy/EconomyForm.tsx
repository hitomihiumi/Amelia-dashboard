"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Text,
  Input,
  Row,
  Column,
  Grid,
  Switch,
  SegmentedControl,
  Slider,
  Line,
  useToast,
  NumberInput,
  Feedback,
} from "@once-ui-system/core";
import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";
import { updateEconomySettings } from "./actions";
import { GuildActionState } from "@/types/dashboard";

import type { GuildSchema } from "@/lib/db/types";
import { useRouter } from "next/navigation";
import { EmojiGlyph } from "@/components/dashboard/discord/EmojiPicker";
import { EmojiPickerDropdown } from "@/components/dashboard/discord/EmojiPickerDropdown";
import { emojiFromString, emojiToText, isUnicodeEmoji } from "@/lib/discord/emojis-api";
import { Section } from "@/components/dashboard/Section";
import { useT } from "@/i18n/client";
import { SLOT_LIMITS, theoreticalReturn } from "@/lib/slots/config";
import styles from "./EconomyForm.module.scss";

type Form = Pick<GuildSchema["economy"], "income" | "currency">;

export function EconomyForm({
  guildId,
  defaultIncome,
  defaultCurrency,
}: { guildId: string; defaultIncome: Form["income"]; defaultCurrency: Form["currency"] }) {
  const t = useT();
  const router = useRouter();
  const { setIsDirty, setSaveAction, setCancelAction } = useUnsavedChanges();
  const { addToast } = useToast();

  const [income, setIncome] = useState<Form["income"]>(defaultIncome);
  const [currency, setCurrency] = useState<Form["currency"]>(defaultCurrency);

  const [baseline, setBaseline] = useState<Form>(() => ({
    income: defaultIncome,
    currency: defaultCurrency,
  }));

  const sameAsBaseline = useMemo(
    () => income === baseline.income && currency === baseline.currency,
    [income, currency, baseline],
  );

  useEffect(() => {
    setIsDirty(!sameAsBaseline);
  }, [sameAsBaseline, setIsDirty]);

  const handleSave = useCallback(async () => {
    const fd = new FormData();
    fd.set("guildId", guildId);
    fd.set("income", JSON.stringify(income));
    fd.set("currency", JSON.stringify(currency));

    const result: GuildActionState = await updateEconomySettings(guildId, fd);
    if (!result) {
      addToast({ variant: "danger", message: t("settings.shared.noResponse") });
      return;
    }
    if (result.ok) {
      setIncome(income);
      setCurrency(currency);
      setBaseline({
        income,
        currency,
      });
      router.refresh();
      addToast({ variant: "success", message: t("settings.shared.saveSuccess") });
      return;
    }
    addToast({ variant: "danger", message: result.error ?? t("settings.shared.saveFailed") });
  }, [guildId, income, currency, router, addToast, t]);

  const handleCancel = useCallback(() => {
    setIncome(baseline.income);
    setCurrency(baseline.currency);
  }, [baseline]);

  useEffect(() => {
    setSaveAction(handleSave);
    setCancelAction(handleCancel);
    return () => {
      setSaveAction(null);
      setCancelAction(null);
    };
  }, [handleSave, handleCancel, setSaveAction, setCancelAction]);

  useEffect(() => {
    return () => {
      setIsDirty(false);
    };
  }, [setIsDirty]);

  const setWork = (patch: Partial<Form["income"]["work"]>) =>
    setIncome((prev) => ({ ...prev, work: { ...prev.work, ...patch } }));
  const setRob = (patch: Partial<Form["income"]["rob"]>) =>
    setIncome((prev) => ({ ...prev, rob: { ...prev.rob, ...patch } }));
  const setSlots = (patch: Partial<Form["income"]["slots"]>) =>
    setIncome((prev) => ({ ...prev, slots: { ...prev.slots, ...patch } }));
  const setRobIncome = (patch: Partial<Form["income"]["rob"]["income"]>) =>
    setIncome((prev) => ({ ...prev, rob: { ...prev.rob, income: { ...prev.rob.income, ...patch } } }));
  const setRobPunishment = (patch: Partial<Form["income"]["rob"]["punishment"]>) =>
    setIncome((prev) => ({
      ...prev,
      rob: { ...prev.rob, punishment: { ...prev.rob.punishment, ...patch } },
    }));

  return (
    <Grid fillWidth gap="24" s={{ style: { gap: "var(--static-space-16)" } }} style={{ minWidth: 0 }} className={styles.layout}>
      <Column as="aside" style={{ minWidth: 0 }} className={styles.aside}>
        <Section
          title={t("settings.economy.currencyTitle")}
          description={t("settings.economy.currencyDescription")}
          num={1}
          icon="money"
        >
          <Column gap="8">
            <Row wrap vertical="center" gap="12">
              <Row
                center
                width="3.5rem"
                minHeight="3.5rem"
                radius="m"
                border="neutral-medium"
                background="neutral-alpha-weak"
                overflow="hidden"
                style={{ flexShrink: 0 }}
                aria-hidden
              >
                <EmojiGlyph value={currency?.emoji} size={30} />
              </Row>
              <Row style={{ flex: "0 1 22rem", minWidth: 0 }}>
                <Input
                  id={"currency-emoji"}
                  label={t("settings.economy.currencyLabel")}
                  value={currency?.emoji || ""}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    isUnicodeEmoji(val)
                      ? setCurrency({ id: null, emoji: val })
                      : setCurrency({ id: emojiFromString(val).id, emoji: val });
                  }}
                />
              </Row>
              <Row style={{ flex: "0 0 auto" }}>
                <EmojiPickerDropdown
                  guildId={guildId}
                  onSelect={(emoji) =>
                    setCurrency({
                      id: emoji.type === "custom" ? emoji.id : null,
                      emoji: emojiToText(emoji),
                    })
                  }
                />
              </Row>
            </Row>
            <Text textVariant="body-default-s" onBackground="neutral-weak">
              {t("settings.economy.currencyHint")}
            </Text>
          </Column>
        </Section>
      </Column>

      <Column style={{ minWidth: 0 }}>
        <Section
          title={t("settings.economy.incomeTitle")}
          description={t("settings.economy.incomeDescription")}
          num={2}
          icon="diamond"
        >
          <Grid fillWidth gap="16" style={{ minWidth: 0 }} className={styles.incomeGrid}>
            <IncomeCard
              title={t("settings.economy.workTitle")}
              description={t("settings.economy.workDescription")}
              enabled={income.work.enabled}
              onToggle={() => setWork({ enabled: !income.work.enabled })}
            >
              <Fields>
                <NumberInput
                  id={"work-min-income"}
                  label={t("settings.economy.minIncome")}
                  value={income.work.min}
                  onValueChange={(value) => setWork({ min: Number(value) })}
                  min={0}
                  max={10000}
                  step={1}
                />
                <NumberInput
                  id={"work-max-income"}
                  label={t("settings.economy.maxIncome")}
                  value={income.work.max}
                  onValueChange={(value) => setWork({ max: Number(value) })}
                  min={0}
                  max={100000}
                  step={1}
                />
                <NumberInput
                  id={"work-cooldown-income"}
                  label={t("settings.economy.cooldown")}
                  value={income.work.cooldown}
                  onValueChange={(value) => setWork({ cooldown: Number(value) })}
                  min={0}
                  max={86400}
                  step={1}
                />
              </Fields>
            </IncomeCard>

            <IncomeCard
              className={styles.rob}
              title={t("settings.economy.robTitle")}
              description={t("settings.economy.robDescription")}
              enabled={income.rob.enabled}
              onToggle={() => setRob({ enabled: !income.rob.enabled })}
            >
              <Text textVariant="label-default-xs" onBackground="neutral-weak" className={styles.groupLabel}>
                {t("settings.economy.income")}
              </Text>
              <SegmentedControl
                defaultValue={income.rob.income.type}
                buttons={[
                  { value: "fixed", label: t("settings.economy.fixed") },
                  { value: "percentage", label: t("settings.economy.percentage") },
                ]}
                onValueChange={(value) => setRobIncome({ type: value as "fixed" | "percentage" })}
              />
              <Fields>
                <NumberInput
                  id={"rob-min-income"}
                  label={t("settings.economy.minIncome")}
                  value={income.rob.income.min}
                  onValueChange={(value) => setRobIncome({ min: Number(value) })}
                  min={0}
                  max={10000}
                  step={1}
                />
                <NumberInput
                  id={"rob-max-income"}
                  label={t("settings.economy.maxIncome")}
                  value={income.rob.income.max}
                  onValueChange={(value) => setRobIncome({ max: Number(value) })}
                  min={0}
                  max={100000}
                  step={1}
                />
                <NumberInput
                  id={"rob-cooldown-income"}
                  label={t("settings.economy.cooldown")}
                  value={income.rob.cooldown}
                  onValueChange={(value) => setRob({ cooldown: Number(value) })}
                  min={0}
                  max={86400}
                  step={1}
                />
              </Fields>
              <Line />
              <Text textVariant="label-default-xs" onBackground="neutral-weak" className={styles.groupLabel}>
                {t("settings.economy.punishmentGroup")}
              </Text>
              <SegmentedControl
                defaultValue={income.rob.punishment.type}
                buttons={[
                  { value: "fixed", label: t("settings.economy.fixed") },
                  { value: "percentage", label: t("settings.economy.percentage") },
                ]}
                onValueChange={(value) => setRobPunishment({ type: value as "fixed" | "percentage" })}
              />
              <Fields>
                <NumberInput
                  id={"rob-min-punishment"}
                  label={t("settings.economy.minPunishment")}
                  value={income.rob.punishment.min}
                  onValueChange={(value) => setRobPunishment({ min: Number(value) })}
                  min={0}
                  max={10000}
                  step={1}
                />
                <NumberInput
                  id={"rob-max-punishment"}
                  label={t("settings.economy.maxPunishment")}
                  value={income.rob.punishment.max}
                  onValueChange={(value) => setRobPunishment({ max: Number(value) })}
                  min={0}
                  max={100000}
                  step={1}
                />
              </Fields>
              <Column gap="4" paddingX="4">
                <Row horizontal="between" vertical="center" gap="16">
                  <Column center>
                    <Text textVariant="body-strong-xl" onBackground="brand-weak">
                      {income.rob.punishment.fail_chance}%
                    </Text>
                    <Text textVariant="body-default-xs" onBackground="neutral-weak">
                      {t("settings.economy.failChance")}
                    </Text>
                  </Column>
                  <Column center>
                    <Text textVariant="body-strong-xl" onBackground="neutral-weak">
                      {100 - income.rob.punishment.fail_chance}%
                    </Text>
                    <Text textVariant="body-default-xs" onBackground="neutral-weak">
                      {t("settings.economy.winChance")}
                    </Text>
                  </Column>
                </Row>
                <Slider
                  value={income.rob.punishment.fail_chance}
                  onValueChange={(value) => setRobPunishment({ fail_chance: value })}
                  min={5}
                  max={95}
                  step={1}
                />
              </Column>
            </IncomeCard>

            <IncomeCard
              title={t("settings.economy.timelyTitle")}
              description={t("settings.economy.timelyDescription")}
              enabled={income.timely.enabled}
              onToggle={() =>
                setIncome((prev) => ({
                  ...prev,
                  timely: { ...prev.timely, enabled: !prev.timely.enabled },
                }))
              }
            >
              <NumberInput
                id={"timely-income"}
                label={t("settings.economy.income")}
                value={income.timely.amount}
                onValueChange={(value) =>
                  setIncome((prev) => ({
                    ...prev,
                    timely: { ...prev.timely, amount: Number(value) },
                  }))
                }
                min={0}
                max={100}
                step={1}
              />
            </IncomeCard>

            <IncomeCard
              title={t("settings.economy.dailyTitle")}
              description={t("settings.economy.dailyDescription")}
              enabled={income.daily.enabled}
              onToggle={() =>
                setIncome((prev) => ({
                  ...prev,
                  daily: { ...prev.daily, enabled: !prev.daily.enabled },
                }))
              }
            >
              <NumberInput
                id={"daily-income"}
                label={t("settings.economy.income")}
                value={income.daily.amount}
                onValueChange={(value) =>
                  setIncome((prev) => ({
                    ...prev,
                    daily: { ...prev.daily, amount: Number(value) },
                  }))
                }
                min={0}
                max={100}
                step={1}
              />
            </IncomeCard>

            <IncomeCard
              title={t("settings.economy.weeklyTitle")}
              description={t("settings.economy.weeklyDescription")}
              enabled={income.weekly.enabled}
              onToggle={() =>
                setIncome((prev) => ({
                  ...prev,
                  weekly: { ...prev.weekly, enabled: !prev.weekly.enabled },
                }))
              }
            >
              <NumberInput
                id={"weekly-income"}
                label={t("settings.economy.income")}
                value={income.weekly.amount}
                onValueChange={(value) =>
                  setIncome((prev) => ({
                    ...prev,
                    weekly: { ...prev.weekly, amount: Number(value) },
                  }))
                }
                min={0}
                max={100}
                step={1}
              />
            </IncomeCard>

            <IncomeCard
              className={styles.slots}
              title={t("settings.economy.slotsTitle")}
              description={t("settings.economy.slotsDescription")}
              enabled={income.slots.enabled}
              onToggle={() => setSlots({ enabled: !income.slots.enabled })}
            >
              <Feedback
                tone="warning"
                title={t("settings.economy.slotsWarningTitle")}
                description={t("settings.economy.slotsWarning")}
              />
              <Fields>
                <NumberInput
                  id={"slots-min-bet"}
                  label={t("settings.economy.slotsMinBet")}
                  value={income.slots.min_bet}
                  onValueChange={(value) => setSlots({ min_bet: Number(value) })}
                  min={1}
                  max={SLOT_LIMITS.maxBet}
                  step={1}
                />
                <NumberInput
                  id={"slots-max-bet"}
                  label={t("settings.economy.slotsMaxBet")}
                  value={income.slots.max_bet}
                  onValueChange={(value) => setSlots({ max_bet: Number(value) })}
                  min={1}
                  max={SLOT_LIMITS.maxBet}
                  step={1}
                />
                <NumberInput
                  id={"slots-cooldown"}
                  label={t("settings.economy.slotsCooldown")}
                  value={income.slots.cooldown}
                  onValueChange={(value) => setSlots({ cooldown: Number(value) })}
                  min={1}
                  max={SLOT_LIMITS.maxCooldown}
                  step={1}
                />
              </Fields>
              <Text textVariant="body-default-xs" onBackground="neutral-weak">
                {t("settings.economy.slotsHint", {
                  rtp: (theoreticalReturn() * 100).toFixed(1),
                })}
              </Text>
            </IncomeCard>
          </Grid>
        </Section>
      </Column>
    </Grid>
  );
}

/** Number fields that share a row while each keeps ~140px. */
function Fields({ children }: { children: React.ReactNode }) {
  return (
    <Grid
      fillWidth
      gap="8"
      style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 140px), 1fr))" }}
    >
      {children}
    </Grid>
  );
}

/** One income type: title, description, enable switch and its fields. */
function IncomeCard({
  title,
  description,
  enabled,
  onToggle,
  className,
  children,
}: {
  title: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Column
      className={[styles.subcard, className].filter(Boolean).join(" ")}
      style={{ minWidth: 0 }}
      background="overlay"
      border="neutral-medium"
      radius="m"
      padding="16"
      gap="12"
    >
      <Row horizontal="between" vertical="start" gap="16">
        <Column gap="4" style={{ minWidth: 0, maxWidth: "60ch" }}>
          <Text textVariant="body-strong-m">{title}</Text>
          <Text textVariant="body-default-xs" onBackground="neutral-weak">
            {description}
          </Text>
        </Column>
        <Switch checked={enabled} onCheckedChange={onToggle} />
      </Row>
      {children}
    </Column>
  );
}
