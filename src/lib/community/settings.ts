import "server-only";
import { prisma } from "@/lib/db/db";
import {
  type MarriageSettings,
  type QuestSettings,
  type TransferSettings,
  normalizeMarriageSettings,
  normalizeQuestSettings,
  normalizeTransferSettings,
} from "@/lib/db/types/Community";

/**
 * Transfers, quests and marriages live in one JSON column each (`Guild.transferSettings`,
 * `questSettings`, `marriageSettings`) that the bot reads on its own; they do not go through the
 * path system of `Guild`. The bot picks a change up within a minute.
 */
export async function readCommunitySettings(guildId: string) {
  const row = await prisma.guild.findUnique({
    where: { id: guildId },
    select: { transferSettings: true, questSettings: true, marriageSettings: true },
  });
  return {
    transfers: normalizeTransferSettings(row?.transferSettings),
    quests: normalizeQuestSettings(row?.questSettings),
    marriage: normalizeMarriageSettings(row?.marriageSettings),
  };
}

type Column = "transferSettings" | "questSettings" | "marriageSettings";

async function write(guildId: string, column: Column, value: object): Promise<void> {
  await prisma.guild.upsert({
    where: { id: guildId },
    update: { [column]: value },
    create: { id: guildId, [column]: value },
  });
}

export const writeTransferSettings = (guildId: string, value: TransferSettings) =>
  write(guildId, "transferSettings", value);
export const writeQuestSettings = (guildId: string, value: QuestSettings) =>
  write(guildId, "questSettings", value);
export const writeMarriageSettings = (guildId: string, value: MarriageSettings) =>
  write(guildId, "marriageSettings", value);
