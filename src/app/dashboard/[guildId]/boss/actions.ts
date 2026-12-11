"use server";

import { revalidatePath } from "next/cache";
import { requireGuildAdmin } from "@/app/dashboard/[guildId]/actions";
import { getT } from "@/i18n/server";
import { readBossSettings, writeBossSettings } from "@/lib/community/boss";
import { BOSS_LIMITS, normalizeBossSettings } from "@/lib/db/types/Boss";
import type { GuildActionState } from "@/types/dashboard";

const isInt = (value: unknown, limits: { min: number; max: number }) =>
  Number.isInteger(value) && (value as number) >= limits.min && (value as number) <= limits.max;

const isIdList = (value: unknown) =>
  Array.isArray(value) &&
  value.length <= BOSS_LIMITS.list &&
  value.every((id) => typeof id === "string" && /^\d{15,25}$/.test(id));

const isId = (value: unknown) => value === null || (typeof value === "string" && /^\d{15,25}$/.test(value));

/** Save the boss settings of a server. The bot picks them up within half a minute. */
export async function updateBossSettings(
  guildId: string,
  formData: FormData,
): Promise<GuildActionState> {
  const t = await getT();
  try {
    const gate = await requireGuildAdmin(guildId);
    if (gate.error) return { ok: false, error: gate.error };

    const raw = formData.get("settings");
    if (typeof raw !== "string") return { ok: false, error: t("settings.errors.missingData") };
    const input = JSON.parse(raw) as Record<string, unknown>;
    const l = BOSS_LIMITS;

    const days = input.schedule_days;
    if (
      typeof input.enabled !== "boolean" ||
      !isId(input.announce_channel) ||
      !isId(input.ping_role) ||
      !isId(input.role_id) ||
      !isIdList(input.channels_whitelist) ||
      !isIdList(input.channels_blacklist) ||
      !isIdList(input.roles_blacklist) ||
      !Array.isArray(days) ||
      days.some((day) => !isInt(day, { min: 0, max: 6 })) ||
      !isInt(input.schedule_hour, l.schedule_hour) ||
      !isInt(input.utc_offset, l.utc_offset) ||
      !isInt(input.duration_hours, l.duration_hours) ||
      !isInt(input.cooldown_s, l.cooldown_s) ||
      !isInt(input.min_length, l.min_length) ||
      !isInt(input.contribution_cap_percent, l.contribution_cap_percent) ||
      !isInt(input.participation_permille, l.participation_permille) ||
      !isInt(input.share_proportional, l.share) ||
      !isInt(input.share_top3, l.share) ||
      !isInt(input.share_last_hit, l.share) ||
      !isInt(input.share_equal, l.share) ||
      !isInt(input.escape_percent, l.escape_percent) ||
      !isInt(input.role_days, l.role_days) ||
      !isInt(input.update_interval_s, l.update_interval_s)
    ) {
      return { ok: false, error: t("boss.errors.invalid") };
    }

    const shares =
      (input.share_proportional as number) +
      (input.share_top3 as number) +
      (input.share_last_hit as number) +
      (input.share_equal as number);
    if (shares !== 100) return { ok: false, error: t("boss.errors.shares", { sum: shares }) };

    // The built-in bosses are chosen on their own page and must not be overwritten from here.
    const current = await readBossSettings(guildId);
    await writeBossSettings(guildId, normalizeBossSettings({ ...input, builtin: current.builtin }));
    revalidatePath(`/dashboard/${guildId}/boss`);
    return { ok: true };
  } catch (error) {
    console.error("[Boss settings]:", error);
    if (error instanceof SyntaxError) return { ok: false, error: t("settings.errors.dataFormat") };
    return { ok: false, error: t("boss.errors.saveFailed") };
  }
}
