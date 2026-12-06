"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Guild } from "@/lib/db/Guild";
import { revalidatePath } from "next/cache";
import { requireGuildAdmin } from "@/app/dashboard/[guildId]/actions";
import { GuildActionState } from "@/types/dashboard";
import { CommandPermission } from "@/lib/db/types";
import { getT } from "@/i18n/server";
import { syncCommandPermissions } from "@/lib/discord/command-permissions";

export async function updateCommandPermissions(
  guildId: string,
  formData: FormData,
): Promise<GuildActionState> {
  const t = await getT();
  try {
    const session = await getServerSession(authOptions);
    if (!session) return { ok: false, error: t("settings.errors.authRequired") };

    const gate = await requireGuildAdmin(guildId);
    if (gate.error) return { ok: false, error: gate.error };

    const permsRaw = formData.get("permissions");
    if (!permsRaw) return { ok: false, error: t("settings.commands.errors.missingPermissions") };

    const permissions = JSON.parse(permsRaw as string) as Record<string, CommandPermission>;

    if (!permissions || typeof permissions !== "object" || Array.isArray(permissions)) {
      return { ok: false, error: t("settings.commands.errors.missingPermissions") };
    }

    for (const [cmdName, data] of Object.entries(permissions)) {
      if (cmdName.length > 32 || !/^[\w-]+$/.test(cmdName))
        return { ok: false, error: t("settings.commands.errors.invalidCommand") };

      if (!data || !Array.isArray(data.roles))
        return { ok: false, error: t("settings.commands.errors.invalidType") };

      if (data.roles.length > 100)
        return { ok: false, error: t("settings.commands.errors.tooManyOverrides") };

      for (const roleEntry of data.roles) {
        if (!/^\d{17,20}$/.test(roleEntry.id)) {
          return {
            ok: false,
            error: t("settings.commands.errors.invalidRoleId", { id: roleEntry.id }),
          };
        }
        if (roleEntry.type !== "allow" && roleEntry.type !== "deny") {
          return { ok: false, error: t("settings.commands.errors.invalidType") };
        }
      }

      if (data.permission !== null && data.permission !== undefined) {
        const pStr = data.permission.toString();
        if (!/^\d+$/.test(pStr))
          return { ok: false, error: t("settings.commands.errors.invalidBitmask") };
      }
    }

    const guild = new Guild(guildId);

    // The whole map: one entry per category, and one per moderation command (/ban, /purge...)
    await guild.set("permissions.commands", permissions);

    // Discord hides a command from members without its required permission: apply the new
    // values to the commands registered on the server
    const sync = await syncCommandPermissions(guildId, permissions).catch((error) => {
      console.error("[Command Perms Sync Error]:", error);
      return "failed" as const;
    });

    revalidatePath(`/dashboard/${guildId}/commands`);
    if (sync === "failed") return { ok: true, warning: t("settings.commands.syncFailed") };
    return { ok: true };
  } catch (error) {
    console.error("[Command Perms Error]:", error);
    return { ok: false, error: t("settings.commands.errors.internal") };
  }
}
