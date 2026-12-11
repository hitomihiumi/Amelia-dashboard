import { Column, Feedback } from "@once-ui-system/core";
import { getServerSession } from "next-auth";
import { PageHeader } from "@/components/layout/PageHeader";
import { getT } from "@/i18n/server";
import { authOptions } from "@/lib/auth";
import { DISCORD_SESSION_EXPIRED_ERROR } from "@/lib/auth-errors";
import { readBossSettings, readRpgSettings } from "@/lib/community/boss";
import type { ChannelPickOption } from "@/lib/discord/channel-type";
import { fetchGuildTextChannels } from "@/lib/discord/channels-api";
import type { DiscordRole } from "@/lib/discord/role-style";
import { fetchGuildRoles } from "@/lib/discord/roles-api";
import { BossForm } from "./BossForm";

export default async function BossPage({ params }: { params: Promise<{ guildId: string }> }) {
  const t = await getT();
  const { guildId } = await params;
  const session = await getServerSession(authOptions);

  let channels: ChannelPickOption[] = [];
  let roles: DiscordRole[] = [];
  let loadError: string | null = null;

  const stored = Promise.all([readBossSettings(guildId), readRpgSettings(guildId)]);

  if (session?.accessToken) {
    try {
      const [roleList, channelList] = await Promise.all([
        fetchGuildRoles(session.accessToken, guildId),
        fetchGuildTextChannels(session.accessToken, guildId),
      ]);
      roles = roleList.map(({ id, name, color }) => ({ id, name, color }));
      channels = channelList as ChannelPickOption[];
    } catch (error) {
      loadError =
        error instanceof Error ? error.message : t("settings.shared.loadChannelsRolesFailed");
    }
  }

  const [boss, rpg] = await stored;

  return (
    <Column gap="24">
      <PageHeader
        eyebrow={t("settings.nav.engagement")}
        title={t("boss.title")}
        description={t("boss.description")}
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

      <BossForm
        guildId={guildId}
        defaultSettings={boss}
        rpgEnabled={rpg.enabled}
        textChannels={channels}
        roles={roles}
      />
    </Column>
  );
}
