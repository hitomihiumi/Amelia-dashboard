"use server";

import { revalidatePath } from "next/cache";
import { requireGuildAdmin } from "@/app/dashboard/[guildId]/actions";
import { getT } from "@/i18n/server";
import { writeQuestSettings } from "@/lib/community/settings";
import { QUEST_LIMITS, QUEST_TYPES, normalizeQuestSettings } from "@/lib/db/types/Community";
import type { GuildActionState } from "@/types/dashboard";

const isInt = (value: unknown, limits: { min: number; max: number }) =>
  Number.isInteger(value) && (value as number) >= limits.min && (value as number) <= limits.max;

/** Save the quest settings of a server. The bot picks them up within a minute. */
export async function updateQuestSettings(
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

    const types = Array.isArray(input.types) ? input.types : null;
    if (
      typeof input.enabled !== "boolean" ||
      !isInt(input.per_day, QUEST_LIMITS.per_day) ||
      !isInt(input.reward, QUEST_LIMITS.reward) ||
      !isInt(input.bonus, QUEST_LIMITS.bonus) ||
      !isInt(input.utc_offset, QUEST_LIMITS.utc_offset) ||
      !isInt(input.streak_percent, QUEST_LIMITS.streak_percent) ||
      !isInt(input.streak_max_days, QUEST_LIMITS.streak_max_days) ||
      !types ||
      types.some((type) => !(QUEST_TYPES as readonly unknown[]).includes(type))
    ) {
      return { ok: false, error: t("quests.errors.invalid") };
    }
    if (types.length === 0) return { ok: false, error: t("quests.types.minOne") };

    await writeQuestSettings(guildId, normalizeQuestSettings(input));
    revalidatePath(`/dashboard/${guildId}/quests`);
    return { ok: true };
  } catch (error) {
    console.error("[Quest settings]:", error);
    if (error instanceof SyntaxError) return { ok: false, error: t("settings.errors.dataFormat") };
    return { ok: false, error: t("quests.errors.saveFailed") };
  }
}
