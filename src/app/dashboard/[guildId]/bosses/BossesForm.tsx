"use client";

import { Button, Column, Feedback, Grid, Row, Select, Tag, Text, Input, useToast } from "@once-ui-system/core";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Section } from "@/components/dashboard/Section";
import { ToggleRow } from "@/components/dashboard/ToggleRow";
import { useT } from "@/i18n/client";
import { BOSS_LIMITS, BUILTIN_BOSSES, type BossTier } from "@/lib/db/types/Boss";
import type { BossDefInfo } from "@/lib/community/boss";
import { NumberField } from "../_community/NumberField";
import { useSettingsForm } from "../_community/useSettingsForm";
import { createBoss, removeBoss, updateBoss, updateBuiltinBosses } from "./actions";

const TIERS: BossTier[] = ["light", "medium", "heavy"];

/** What a tier starts with, as in the bot (`BOSS.tiers`): the HP at 20 active members and the pool. */
const TIER_DEFAULTS: Record<BossTier, { hp: number; pool: number }> = {
  light: { hp: 5_000, pool: 2_000 },
  medium: { hp: 12_000, pool: 5_000 },
  heavy: { hp: 30_000, pool: 12_000 },
};

const GRID = {
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
  alignItems: "start",
} as const;

interface Draft {
  name: string;
  tier: BossTier;
  baseHp: number;
  pool: number;
  enabled: boolean;
}

/** A form for one boss of the server: a new one or an existing one. It saves on its own button. */
function BossEditor({
  guildId,
  def,
  onDone,
}: {
  guildId: string;
  def: BossDefInfo | null;
  onDone: () => void;
}) {
  const t = useT();
  const router = useRouter();
  const { addToast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);

  const [draft, setDraft] = useState<Draft>({
    name: def?.name ?? "",
    tier: def?.tier ?? "medium",
    baseHp: def?.baseHp ?? TIER_DEFAULTS.medium.hp,
    pool: def?.pool ?? TIER_DEFAULTS.medium.pool,
    enabled: def?.enabled ?? true,
  });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(def?.image ?? null);
  const [removeImage, setRemoveImage] = useState(false);
  const [busy, setBusy] = useState(false);

  const patch = (next: Partial<Draft>) => setDraft((prev) => ({ ...prev, ...next }));

  const pickFile = (chosen: File | null) => {
    if (!chosen) return;
    setFile(chosen);
    setRemoveImage(false);
    setPreview(URL.createObjectURL(chosen));
  };

  const save = async () => {
    setBusy(true);
    const fd = new FormData();
    fd.set("name", draft.name);
    fd.set("tier", draft.tier);
    fd.set("baseHp", String(draft.baseHp));
    fd.set("pool", String(draft.pool));
    fd.set("enabled", draft.enabled ? "1" : "0");
    if (file) fd.set("image", file);
    if (removeImage) fd.set("removeImage", "1");

    const result = def ? await updateBoss(guildId, def.id, fd) : await createBoss(guildId, fd);
    setBusy(false);
    if (result?.ok) {
      addToast({ variant: "success", message: t("settings.shared.saveSuccess") });
      router.refresh();
      onDone();
    } else {
      addToast({ variant: "danger", message: result?.error ?? t("settings.shared.saveFailed") });
    }
  };

  const remove = async () => {
    if (!def) return;
    setBusy(true);
    const result = await removeBoss(guildId, def.id);
    setBusy(false);
    if (result?.ok) {
      addToast({ variant: "success", message: t("bosses.custom.deleted") });
      router.refresh();
      onDone();
    } else {
      addToast({ variant: "danger", message: result?.error ?? t("settings.shared.saveFailed") });
    }
  };

  return (
    <Column
      fillWidth
      gap="16"
      padding="16"
      radius="l"
      border="neutral-alpha-weak"
      background="surface"
    >
      <Grid fillWidth gap="24" style={GRID}>
        <Input
          id={`boss-name-${def?.id ?? "new"}`}
          label={t("bosses.custom.name")}
          value={draft.name}
          maxLength={BOSS_LIMITS.name}
          onChange={(event) => patch({ name: event.target.value })}
        />
        <Select
          id={`boss-tier-${def?.id ?? "new"}`}
          label={t("bosses.custom.tier")}
          value={draft.tier}
          options={TIERS.map((tier) => ({ label: t(`bosses.tiers.${tier}`), value: tier }))}
          onValueChange={(value) => {
            const tier = String(value) as BossTier;
            // A new boss starts from what its tier is; an existing one keeps what was set.
            patch(def ? { tier } : { tier, baseHp: TIER_DEFAULTS[tier].hp, pool: TIER_DEFAULTS[tier].pool });
          }}
        />
        <NumberField
          id={`boss-hp-${def?.id ?? "new"}`}
          label={t("bosses.custom.hp")}
          description={t("bosses.custom.hpHint", BOSS_LIMITS.baseHp)}
          value={draft.baseHp}
          onChange={(value) => patch({ baseHp: value })}
          min={BOSS_LIMITS.baseHp.min}
          max={BOSS_LIMITS.baseHp.max}
        />
        <NumberField
          id={`boss-pool-${def?.id ?? "new"}`}
          label={t("bosses.custom.pool")}
          description={t("bosses.custom.poolHint", BOSS_LIMITS.pool)}
          value={draft.pool}
          onChange={(value) => patch({ pool: value })}
          min={BOSS_LIMITS.pool.min}
          max={BOSS_LIMITS.pool.max}
        />
      </Grid>

      <Row gap="16" vertical="center" wrap>
        {preview && !removeImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt=""
            width={96}
            height={96}
            style={{ borderRadius: 16, objectFit: "cover" }}
          />
        ) : (
          <Column
            width={96}
            height={96}
            center
            radius="l"
            border="neutral-alpha-medium"
            style={{ borderStyle: "dashed" }}
          >
            <Text textVariant="body-default-xs" onBackground="neutral-weak">
              {t("bosses.custom.noImage")}
            </Text>
          </Column>
        )}
        <Column gap="8">
          <Row gap="8" wrap>
            <Button size="s" variant="secondary" onClick={() => fileInput.current?.click()}>
              {t("bosses.custom.upload")}
            </Button>
            {(preview || def?.image) && !removeImage && (
              <Button
                size="s"
                variant="tertiary"
                onClick={() => {
                  setFile(null);
                  setPreview(null);
                  setRemoveImage(true);
                }}
              >
                {t("bosses.custom.removeImage")}
              </Button>
            )}
          </Row>
          <Text textVariant="body-default-xs" onBackground="neutral-weak">
            {t("bosses.custom.imageHint")}
          </Text>
          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            style={{ display: "none" }}
            onChange={(event) => {
              pickFile(event.target.files?.[0] ?? null);
              event.target.value = "";
            }}
          />
        </Column>
      </Row>

      <ToggleRow
        label={t("bosses.custom.enabled")}
        description={t("bosses.custom.enabledHint")}
        checked={draft.enabled}
        onCheckedChange={() => patch({ enabled: !draft.enabled })}
      />

      <Row gap="8" horizontal="end">
        {def && (
          <Button variant="secondary" size="s" onClick={remove} disabled={busy}>
            {t("bosses.custom.delete")}
          </Button>
        )}
        <Button variant="tertiary" size="s" onClick={onDone} disabled={busy}>
          {t("bosses.custom.cancel")}
        </Button>
        <Button size="s" onClick={save} disabled={busy || draft.name.trim() === ""} loading={busy}>
          {t("bosses.custom.save")}
        </Button>
      </Row>
    </Column>
  );
}

export function BossesForm({
  guildId,
  builtin,
  defs,
  limit,
  premium,
}: {
  guildId: string;
  builtin: string[];
  defs: BossDefInfo[];
  limit: number;
  premium: boolean;
}) {
  const t = useT();
  const { settings, update } = useSettingsForm({ builtin }, (fd) => updateBuiltinBosses(guildId, fd));
  const [editing, setEditing] = useState<string | null>(null);

  const toggle = (key: string) =>
    update({
      builtin: BUILTIN_BOSSES.map((boss) => boss.key).filter((k) =>
        k === key ? !settings.builtin.includes(k) : settings.builtin.includes(k),
      ),
    });

  const full = defs.length >= limit;

  return (
    <Column gap="24">
      <Section
        title={t("bosses.builtin.title")}
        description={t("bosses.builtin.description")}
        num={1}
        icon="navBoss"
      >
        <Grid
          fillWidth
          gap="16"
          style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))" }}
        >
          {BUILTIN_BOSSES.map((boss) => (
            <ToggleRow
              key={boss.key}
              label={t(`bosses.builtin.${boss.key}`)}
              description={t("bosses.builtin.line", {
                tier: t(`bosses.tiers.${boss.tier}`),
                hp: TIER_DEFAULTS[boss.tier].hp.toLocaleString("en-US"),
                pool: TIER_DEFAULTS[boss.tier].pool.toLocaleString("en-US"),
              })}
              checked={settings.builtin.includes(boss.key)}
              onCheckedChange={() => toggle(boss.key)}
            />
          ))}
        </Grid>
      </Section>

      <Section
        title={t("bosses.custom.title")}
        description={t("bosses.custom.description", { count: defs.length, limit })}
        num={2}
        icon="navBosses"
        premium={false}
      >
        {defs.length === 0 && editing !== "new" && (
          <Text textVariant="body-default-s" onBackground="neutral-weak">
            {t("bosses.custom.empty")}
          </Text>
        )}

        {defs.map((def) =>
          editing === def.id ? (
            <BossEditor key={def.id} guildId={guildId} def={def} onDone={() => setEditing(null)} />
          ) : (
            <Row
              key={def.id}
              fillWidth
              gap="16"
              padding="12"
              radius="l"
              border="neutral-alpha-weak"
              vertical="center"
            >
              {def.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={def.image}
                  alt=""
                  width={56}
                  height={56}
                  style={{ borderRadius: 12, objectFit: "cover" }}
                />
              ) : (
                <Column width={56} height={56} center radius="m" background="neutral-alpha-weak">
                  <Text textVariant="label-default-s">{def.name.slice(0, 1).toUpperCase()}</Text>
                </Column>
              )}
              <Column gap="4" flex={1} minWidth={0}>
                <Row gap="8" vertical="center" wrap>
                  <Text textVariant="label-strong-m">{def.name}</Text>
                  <Tag size="s">{t(`bosses.tiers.${def.tier}`)}</Tag>
                  {!def.enabled && <Tag size="s">{t("bosses.custom.off")}</Tag>}
                </Row>
                <Text textVariant="body-default-xs" onBackground="neutral-weak">
                  {t("bosses.custom.line", {
                    hp: def.baseHp.toLocaleString("en-US"),
                    pool: def.pool.toLocaleString("en-US"),
                  })}
                </Text>
              </Column>
              <Button size="s" variant="secondary" onClick={() => setEditing(def.id)}>
                {t("bosses.custom.edit")}
              </Button>
            </Row>
          ),
        )}

        {editing === "new" && (
          <BossEditor guildId={guildId} def={null} onDone={() => setEditing(null)} />
        )}

        {editing !== "new" &&
          (full ? (
            <Feedback
              tone="info"
              title={t("bosses.custom.limitTitle", { count: defs.length, limit })}
              description={premium ? t("bosses.custom.limitPremium") : t("bosses.custom.limitFree", { limit: BOSS_LIMITS.customBosses.premium })}
            />
          ) : (
            <Row>
              <Button size="s" onClick={() => setEditing("new")}>
                {t("bosses.custom.add")}
              </Button>
            </Row>
          ))}
      </Section>
    </Column>
  );
}
