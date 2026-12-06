import "server-only";

import type { CommandPermission } from "@/lib/db/types";
import { botFetch } from "./rest";

interface RegisteredCommand {
  id: string;
  name: string;
  default_member_permissions: string | null;
}

export type CommandSyncResult = "synced" | "unavailable" | "failed";

/**
 * Apply the saved required permissions to the slash commands the bot registered on the server, so
 * Discord shows each command only to members who hold its permission. The bot registers commands
 * per server with these values too (on start, on join), this only updates what changed.
 * "unavailable": no bot token or app id, or the server has no commands of its own yet (the bot
 * has not restarted since per-server commands): the bot applies the settings when it does.
 */
export async function syncCommandPermissions(
  guildId: string,
  permissions: Record<string, Pick<CommandPermission, "permission">>,
): Promise<CommandSyncResult> {
  const appId = process.env.DISCORD_CLIENT_ID?.trim();
  if (!appId) return "unavailable";

  const base = `/applications/${appId}/guilds/${guildId}/commands`;
  const res = await botFetch(base);
  if (!res) return "unavailable";
  if (!res.ok) return "failed";

  const registered = (await res.json()) as RegisteredCommand[];
  if (!Array.isArray(registered) || registered.length === 0) return "unavailable";

  let ok = true;
  for (const command of registered) {
    const entry = permissions[command.name];
    if (!entry || entry.permission === undefined) continue;

    const wanted = entry.permission === null ? null : String(entry.permission);
    if ((command.default_member_permissions ?? null) === wanted) continue;

    const patch = await botFetch(`${base}/${command.id}`, {
      method: "PATCH",
      body: JSON.stringify({ default_member_permissions: wanted }),
    });
    if (!patch?.ok) ok = false;
  }

  return ok ? "synced" : "failed";
}
