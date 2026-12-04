"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { Guild } from "@/lib/db/Guild";
import { requireGuildAdmin } from "@/app/dashboard/[guildId]/actions";
import { fetchGuildTextChannels } from "@/lib/discord/channels-api";
import type { GuildActionState } from "@/types/dashboard";
import {
  ALERT_THRESHOLD_LIMITS,
  ANTI_SCRAPER_MODES,
  type AntiScraperSettings,
  INACTIVE_DAYS_LIMITS,
  normalizeAntiScraperSettings,
} from "@/lib/db/types/AntiScraper";
import { getT } from "@/i18n/server";

const SNOWFLAKE = /^\d{17,20}$/;

function inRange(value: unknown, limits: { min: number; max: number }): boolean {
  return (
    Number.isInteger(value) && (value as number) >= limits.min && (value as number) <= limits.max
  );
}

/** Save the anti-scraper settings of a server. The bot picks them up within a minute. */
export async function updateAntiScraperSettings(
  guildId: string,
  formData: FormData,
): Promise<GuildActionState> {
  const t = await getT();
  try {
    const gate = await requireGuildAdmin(guildId);
    if (gate.error) return { ok: false, error: gate.error };

    const raw = formData.get("settings");
    if (!raw) return { ok: false, error: t("moderation.errors.missingData") };
    const input = JSON.parse(raw as string) as Partial<AntiScraperSettings>;

    if (
      typeof input.enabled !== "boolean" ||
      typeof input.share_to_global !== "boolean" ||
      !ANTI_SCRAPER_MODES.includes(input.mode as AntiScraperSettings["mode"]) ||
      !inRange(input.alert_threshold, ALERT_THRESHOLD_LIMITS) ||
      !inRange(input.inactive_after_days, INACTIVE_DAYS_LIMITS) ||
      (input.alert_channel !== null && !SNOWFLAKE.test(String(input.alert_channel)))
    ) {
      return { ok: false, error: t("scrapers.guild.errors.invalid") };
    }

    if (input.alert_channel) {
      const session = await getServerSession(authOptions);
      const channels = session?.accessToken
        ? await fetchGuildTextChannels(session.accessToken, guildId).catch(() => null)
        : null;
      // When Discord cannot be asked, trust the picker; the bot checks the channel before sending.
      if (channels && !channels.some((channel) => channel.id === input.alert_channel)) {
        return { ok: false, error: t("scrapers.guild.errors.channel") };
      }
    }

    const guild = new Guild(guildId);
    const current = normalizeAntiScraperSettings(await guild.get("moderation.anti_scraper"));
    const next = normalizeAntiScraperSettings({
      ...current,
      enabled: input.enabled,
      mode: input.mode,
      share_to_global: input.share_to_global,
      alert_channel: input.alert_channel ?? null,
      alert_threshold: input.alert_threshold,
      inactive_after_days: input.inactive_after_days,
      // Activity is only known for members who join after this moment.
      enabled_at: input.enabled
        ? (current.enabled_at ?? new Date().toISOString())
        : current.enabled_at,
    });

    await guild.set("moderation.anti_scraper", next);
    revalidatePath(`/dashboard/${guildId}/moderation/scrapers`);
    return { ok: true };
  } catch (error) {
    console.error("[Anti-scraper settings]:", error);
    return { ok: false, error: t("scrapers.guild.errors.saveFailed") };
  }
}
