import "server-only";

import { type GuildBrief, fetchGuildBrief } from "@/lib/discord/rest";
import { notFound } from "next/navigation";
import { cache } from "react";

/**
 * The server of the public report and appeal pages, or a 404. Every page calls it before it reads
 * anything: pages run next to their layout, and reading the settings of a server that does not
 * exist would store a row for it.
 *
 * Asked with the bot token: a banned user is not a member any more and could not see the server
 * through their own Discord session.
 */
export const requireSubmitGuild = cache(async (guildId: string): Promise<GuildBrief> => {
  if (!/^\d{17,20}$/.test(guildId)) notFound();
  const guild = await fetchGuildBrief(guildId);
  if (!guild) notFound();
  return guild;
});
