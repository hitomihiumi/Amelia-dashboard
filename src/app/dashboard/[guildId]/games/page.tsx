import { PageHeader } from "@/components/layout/PageHeader";
import { requireGuildAccess } from "@/lib/dashboard/access";
import { getT } from "@/i18n/server";
import { authOptions } from "@/lib/auth";
import { DISCORD_SESSION_EXPIRED_ERROR } from "@/lib/auth-errors";
import { Guild } from "@/lib/db/Guild";
import { early } from "@/lib/utils";
import type { ChannelPickOption } from "@/lib/discord/channel-type";
import { fetchGuildTextVoiceAndCategories } from "@/lib/discord/channels-api";
import type { DiscordRole } from "@/lib/discord/role-style";
import { fetchGuildRoles } from "@/lib/discord/roles-api";
import { normalizeFindTeam } from "@/lib/games/findTeam";
import { Column, Feedback } from "@once-ui-system/core";
import { getServerSession } from "next-auth";
import { GamesForm } from "./GamesForm";

export default async function GamesSettingsPage({
  params,
}: {
  params: Promise<{ guildId: string }>;
}) {
  const t = await getT();
  const { guildId } = await params;
  await requireGuildAccess(guildId);
  const session = await getServerSession(authOptions);

  let textChannels: ChannelPickOption[] = [];
  let roles: DiscordRole[] = [];
  let loadError: string | null = null;

  // Started first: the database read overlaps with the Discord requests.
  const storedPromise = early(new Guild(guildId).get("utils.find_team"));

  if (session?.accessToken) {
    try {
      const [list, bundle] = await Promise.all([
        fetchGuildRoles(session.accessToken, guildId),
        fetchGuildTextVoiceAndCategories(session.accessToken, guildId),
      ]);
      roles = list.map(({ id, name, color }) => ({ id, name, color }));
      textChannels = bundle.textChannels.map((c) => ({ ...c }));
    } catch (e) {
      loadError = e instanceof Error ? e.message : t("settings.shared.loadChannelsRolesFailed");
    }
  }

  const settings = normalizeFindTeam(await storedPromise);

  return (
    <Column gap="24">
      <PageHeader
        eyebrow={t("settings.nav.utils")}
        title={t("games.title")}
        description={t("games.description")}
      />

      {loadError &&
        (loadError === DISCORD_SESSION_EXPIRED_ERROR ? (
          <Feedback
            tone="danger"
            title={t("settings.shared.sessionExpiredTitle")}
            description={t("settings.shared.sessionExpiredText")}
          />
        ) : (
          <Feedback tone="danger" title={t("settings.shared.errorTitle")} description={loadError} />
        ))}

      <GamesForm
        guildId={guildId}
        defaultSettings={settings}
        textChannels={textChannels}
        roles={roles}
      />
    </Column>
  );
}
