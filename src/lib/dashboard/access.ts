import "server-only";

import { cache } from "react";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getGuildAccessForDashboard } from "@/lib/discord/guilds-api";

export type GuildAccess = Awaited<ReturnType<typeof getGuildAccessForDashboard>>;

/**
 * Lets only administrators of the server past; everyone else is redirected.
 *
 * Every page under `/dashboard/[guildId]` awaits this before it reads anything. The check in the
 * layout is not enough: Next renders a page alongside its layouts, so what the page reads is sent
 * even when the layout redirects, and a client navigation may skip the layout altogether.
 * Cached per request, so the layout and the page share one check.
 */
export const requireGuildAccess = cache(async (guildId: string): Promise<GuildAccess> => {
  const session = await getServerSession(authOptions);
  if (!session?.accessToken) redirect("/");

  let access: GuildAccess;
  try {
    access = await getGuildAccessForDashboard(session.accessToken, guildId);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`[Dashboard] Could not check the access to server ${guildId}: ${reason}`);
    // Signing in again helps only when Discord refuses the token.
    redirect(`/dashboard?discord=${/^Discord API 40[13]/.test(reason) ? "access" : "busy"}`);
  }
  if (!access.allowed) redirect("/dashboard");

  return access;
});
