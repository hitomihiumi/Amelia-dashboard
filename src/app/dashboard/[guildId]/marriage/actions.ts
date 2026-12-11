"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { requireGuildAdmin } from "@/app/dashboard/[guildId]/actions";
import { getT } from "@/i18n/server";
import { authOptions } from "@/lib/auth";
import { writeMarriageSettings } from "@/lib/community/settings";
import { MARRIAGE_LIMITS, normalizeMarriageSettings } from "@/lib/db/types/Community";
import { fetchGuildTextChannels } from "@/lib/discord/channels-api";
import { fetchGuildRoles } from "@/lib/discord/roles-api";
import type { GuildActionState } from "@/types/dashboard";

const SNOWFLAKE = /^\d{15,25}$/;

const isInt = (value: unknown, min: number, max: number) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

/** Save the marriage settings of a server. The bot picks them up at once. */
export async function updateMarriageSettings(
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

    const { cost } = MARRIAGE_LIMITS;
    const isId = (value: unknown) =>
      value === null || (typeof value === "string" && SNOWFLAKE.test(value));
    if (
      typeof input.enabled !== "boolean" ||
      !isInt(input.cost, cost.min, cost.max) ||
      !isInt(input.divorce_cost, cost.min, cost.max) ||
      !isId(input.role_id) ||
      !isId(input.announce_channel)
    ) {
      return { ok: false, error: t("marriage.errors.invalid") };
    }

    // When Discord cannot be asked the picker is trusted; the bot checks both before using them.
    const session = await getServerSession(authOptions);
    if (session?.accessToken) {
      if (input.role_id) {
        const roles = await fetchGuildRoles(session.accessToken, guildId).catch(() => null);
        if (roles && !roles.some((role) => role.id === input.role_id)) {
          return { ok: false, error: t("marriage.errors.role") };
        }
      }
      if (input.announce_channel) {
        const channels = await fetchGuildTextChannels(session.accessToken, guildId).catch(
          () => null,
        );
        if (channels && !channels.some((channel) => channel.id === input.announce_channel)) {
          return { ok: false, error: t("marriage.errors.channel") };
        }
      }
    }

    await writeMarriageSettings(guildId, normalizeMarriageSettings(input));
    revalidatePath(`/dashboard/${guildId}/marriage`);
    return { ok: true };
  } catch (error) {
    console.error("[Marriage settings]:", error);
    if (error instanceof SyntaxError) return { ok: false, error: t("settings.errors.dataFormat") };
    return { ok: false, error: t("marriage.errors.saveFailed") };
  }
}
