import { Guild } from "@/lib/db/Guild";
import { requireGuildAccess } from "@/lib/dashboard/access";
import { early } from "@/lib/utils";
import { PrivateForm } from "@/app/dashboard/[guildId]/private/PrivateForm";
import { Column, Feedback } from "@once-ui-system/core";
import { PageHeader } from "@/components/layout/PageHeader";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ChannelPickOption } from "@/lib/discord/channel-type";
import { fetchGuildTextVoiceAndCategories } from "@/lib/discord/channels-api";
import { DISCORD_SESSION_EXPIRED_ERROR } from "@/lib/auth-errors";
import { getT } from "@/i18n/server";

export default async function GeneralSettingsPage({
  params,
}: {
  params: Promise<{ guildId: string }>;
}) {
  const t = await getT();
  const resolvedParams = await params;
  await requireGuildAccess(resolvedParams.guildId);
  const session = await getServerSession(authOptions);

  let voiceChannels: ChannelPickOption[] = [];
  let categories: ChannelPickOption[] = [];
  let loadError: string | null = null;

  const guild = new Guild(resolvedParams.guildId);
  // Started first: the database read overlaps with the Discord request.
  const settingsPromise = early(guild.get("utils.join_to_create"));

  if (session?.accessToken) {
    try {
      const bundle = await fetchGuildTextVoiceAndCategories(
        session.accessToken,
        resolvedParams.guildId,
      );
      voiceChannels = bundle.voiceChannels.map((c) => ({ ...c }));
      categories = bundle.categories.map((c) => ({ ...c }));
    } catch (e) {
      loadError = e instanceof Error ? e.message : t("settings.shared.loadChannelsFailed");
    }
  }

  const settings = await settingsPromise;

  return (
    <Column gap="24">
      <PageHeader
        eyebrow={t("settings.nav.utils")}
        title={t("settings.private.title")}
        description={t("settings.private.description")}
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

      <PrivateForm
        guildId={resolvedParams.guildId}
        defaultJTC={settings}
        voiceChannels={voiceChannels}
        categories={categories}
      />
    </Column>
  );
}
