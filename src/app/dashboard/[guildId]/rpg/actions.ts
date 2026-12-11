"use server";

import { revalidatePath } from "next/cache";
import { requireGuildAdmin } from "@/app/dashboard/[guildId]/actions";
import { getT } from "@/i18n/server";
import { writeRpgSettings } from "@/lib/community/boss";
import { RPG_LIMITS, normalizeRpgSettings } from "@/lib/db/types/Boss";
import type { GuildActionState } from "@/types/dashboard";

const isInt = (value: unknown, limits: { min: number; max: number }) =>
  Number.isInteger(value) && (value as number) >= limits.min && (value as number) <= limits.max;

/** Save the RPG settings of a server. The bot picks them up within half a minute. */
export async function updateRpgSettings(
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

    if (
      typeof input.enabled !== "boolean" ||
      !isInt(input.fallback_cap, RPG_LIMITS.fallback_cap) ||
      !isInt(input.starter_price, RPG_LIMITS.starter_price)
    ) {
      return { ok: false, error: t("rpg.errors.invalid") };
    }

    await writeRpgSettings(guildId, normalizeRpgSettings(input));
    revalidatePath(`/dashboard/${guildId}/rpg`);
    return { ok: true };
  } catch (error) {
    console.error("[RPG settings]:", error);
    if (error instanceof SyntaxError) return { ok: false, error: t("settings.errors.dataFormat") };
    return { ok: false, error: t("rpg.errors.saveFailed") };
  }
}
