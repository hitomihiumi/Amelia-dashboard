"use server";

import { revalidatePath } from "next/cache";
import { requireGuildAdmin } from "@/app/dashboard/[guildId]/actions";
import { getT } from "@/i18n/server";
import { writeTransferSettings } from "@/lib/community/settings";
import { TRANSFER_LIMITS, normalizeTransferSettings } from "@/lib/db/types/Community";
import type { GuildActionState } from "@/types/dashboard";

const isInt = (value: unknown, min: number, max: number) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

/** Save the transfer settings of a server. The bot picks them up at once. */
export async function updateTransferSettings(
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

    const { amount, fee_percent } = TRANSFER_LIMITS;
    if (
      typeof input.enabled !== "boolean" ||
      !isInt(input.min_amount, amount.min, amount.max) ||
      !isInt(input.max_amount, 0, amount.max) ||
      !isInt(input.fee_percent, fee_percent.min, fee_percent.max) ||
      !isInt(input.daily_limit, 0, amount.max) ||
      (input.max_amount !== 0 && (input.max_amount as number) < (input.min_amount as number))
    ) {
      return { ok: false, error: t("transfers.errors.invalid") };
    }

    await writeTransferSettings(guildId, normalizeTransferSettings(input));
    revalidatePath(`/dashboard/${guildId}/transfers`);
    return { ok: true };
  } catch (error) {
    console.error("[Transfer settings]:", error);
    if (error instanceof SyntaxError) return { ok: false, error: t("settings.errors.dataFormat") };
    return { ok: false, error: t("transfers.errors.saveFailed") };
  }
}
