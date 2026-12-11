"use server";

import { revalidatePath } from "next/cache";
import { requireGuildAdmin } from "@/app/dashboard/[guildId]/actions";
import { Guild } from "@/lib/db/Guild";
import { getT } from "@/i18n/server";
import {
  createBossDef,
  deleteBossDef,
  readBossSettings,
  updateBossDef,
  validateBossDef,
  writeBossSettings,
  type BossDefInput,
} from "@/lib/community/boss";
import { BOSS_LIMITS, BUILTIN_BOSSES, isBossTier, normalizeBossSettings } from "@/lib/db/types/Boss";
import { isPremiumActive } from "@/lib/db/types";
import { processImage } from "@/lib/images/process";
import type { GuildActionState } from "@/types/dashboard";

/** Size a boss picture is cut to: the card shows it at 220 × 220, this keeps it sharp on high-DPI. */
const IMAGE_SIZE = 440;

/** Which built-in bosses may appear. Saved from the unsaved-changes bar of the page. */
export async function updateBuiltinBosses(
  guildId: string,
  formData: FormData,
): Promise<GuildActionState> {
  const t = await getT();
  try {
    const gate = await requireGuildAdmin(guildId);
    if (gate.error) return { ok: false, error: gate.error };

    const raw = formData.get("settings");
    if (typeof raw !== "string") return { ok: false, error: t("settings.errors.missingData") };
    const input = JSON.parse(raw) as { builtin?: unknown };
    const known = BUILTIN_BOSSES.map((boss) => boss.key) as string[];
    if (!Array.isArray(input.builtin) || input.builtin.some((key) => !known.includes(key as string))) {
      return { ok: false, error: t("bosses.errors.invalid") };
    }

    const current = await readBossSettings(guildId);
    await writeBossSettings(guildId, normalizeBossSettings({ ...current, builtin: input.builtin }));
    revalidatePath(`/dashboard/${guildId}/bosses`);
    return { ok: true };
  } catch (error) {
    console.error("[Builtin bosses]:", error);
    return { ok: false, error: t("bosses.errors.saveFailed") };
  }
}

type Parsed =
  | { ok: true; input: BossDefInput; file: File | null; removeImage: boolean }
  | { ok: false; error: string };

async function parseDef(formData: FormData): Promise<Parsed> {
  const t = await getT();
  const tier = formData.get("tier");
  const input: Partial<BossDefInput> = {
    name: String(formData.get("name") ?? ""),
    tier: isBossTier(tier) ? tier : undefined,
    baseHp: Number(formData.get("baseHp")),
    pool: Number(formData.get("pool")),
    enabled: formData.get("enabled") === "1",
  };
  const bad = validateBossDef(input);
  if (bad === "name") return { ok: false, error: t("bosses.errors.name", { max: BOSS_LIMITS.name }) };
  if (bad === "tier") return { ok: false, error: t("bosses.errors.tier") };
  if (bad === "hp") return { ok: false, error: t("bosses.errors.hp", BOSS_LIMITS.baseHp) };
  if (bad === "pool") return { ok: false, error: t("bosses.errors.pool", BOSS_LIMITS.pool) };

  const file = formData.get("image");
  return {
    ok: true,
    input: input as BossDefInput,
    file: file instanceof File && file.size > 0 ? file : null,
    removeImage: formData.get("removeImage") === "1",
  };
}

async function picture(file: File): Promise<{ ok: true; data: Buffer } | { ok: false; error: string }> {
  const t = await getT();
  const result = await processImage(Buffer.from(await file.arrayBuffer()), {
    kind: "cover",
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
  });
  if (!result.ok) {
    return { ok: false, error: t(result.error === "tooBig" ? "bosses.errors.tooBig" : "bosses.errors.notAPicture") };
  }
  return { ok: true, data: result.data };
}

/** Create a boss of the server (3 of them, 10 with Premium). */
export async function createBoss(guildId: string, formData: FormData): Promise<GuildActionState> {
  const t = await getT();
  try {
    const gate = await requireGuildAdmin(guildId);
    if (gate.error) return { ok: false, error: gate.error };

    const parsed = await parseDef(formData);
    if (!parsed.ok) return parsed;

    let image: Buffer | null = null;
    if (parsed.file) {
      const made = await picture(parsed.file);
      if (!made.ok) return made;
      image = made.data;
    }

    const premium = isPremiumActive(await new Guild(guildId).get("premium"));
    const limit = premium ? BOSS_LIMITS.customBosses.premium : BOSS_LIMITS.customBosses.free;
    const result = await createBossDef(guildId, parsed.input, image, limit);
    if (!result.ok) {
      return { ok: false, error: t(premium ? "bosses.errors.limitPremium" : "bosses.errors.limitFree", { limit }) };
    }
    revalidatePath(`/dashboard/${guildId}/bosses`);
    return { ok: true };
  } catch (error) {
    console.error("[Boss create]:", error);
    return { ok: false, error: t("bosses.errors.saveFailed") };
  }
}

export async function updateBoss(
  guildId: string,
  id: string,
  formData: FormData,
): Promise<GuildActionState> {
  const t = await getT();
  try {
    const gate = await requireGuildAdmin(guildId);
    if (gate.error) return { ok: false, error: gate.error };

    const parsed = await parseDef(formData);
    if (!parsed.ok) return parsed;

    let image: { set: Buffer } | { remove: true } | null = null;
    if (parsed.file) {
      const made = await picture(parsed.file);
      if (!made.ok) return made;
      image = { set: made.data };
    } else if (parsed.removeImage) {
      image = { remove: true };
    }

    if (!(await updateBossDef(guildId, id, parsed.input, image))) {
      return { ok: false, error: t("bosses.errors.notFound") };
    }
    revalidatePath(`/dashboard/${guildId}/bosses`);
    return { ok: true };
  } catch (error) {
    console.error("[Boss update]:", error);
    return { ok: false, error: t("bosses.errors.saveFailed") };
  }
}

export async function removeBoss(guildId: string, id: string): Promise<GuildActionState> {
  const t = await getT();
  try {
    const gate = await requireGuildAdmin(guildId);
    if (gate.error) return { ok: false, error: gate.error };
    if (!(await deleteBossDef(guildId, id))) return { ok: false, error: t("bosses.errors.notFound") };
    revalidatePath(`/dashboard/${guildId}/bosses`);
    return { ok: true };
  } catch (error) {
    console.error("[Boss delete]:", error);
    return { ok: false, error: t("bosses.errors.saveFailed") };
  }
}
