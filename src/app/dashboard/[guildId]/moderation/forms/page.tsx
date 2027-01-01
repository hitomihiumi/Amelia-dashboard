import React from "react";
import { requireGuildAccess } from "@/lib/dashboard/access";
import { getServerSession } from "next-auth";
import { Column, Feedback } from "@once-ui-system/core";
import { PageHeader } from "@/components/layout/PageHeader";
import { authOptions } from "@/lib/auth";
import { Guild } from "@/lib/db/Guild";
import { fetchGuildTextChannels } from "@/lib/discord/channels-api";
import { DISCORD_SESSION_EXPIRED_ERROR } from "@/lib/auth-errors";
import { normalizeForm } from "@/lib/moderation/forms";
import { baseURL } from "@/resources";
import type { ChannelPickOption } from "@/lib/discord/channel-type";
import { getT } from "@/i18n/server";
import { FormsBuilder } from "./FormsBuilder";

export default async function ModerationFormsPage({
  params,
}: {
  params: Promise<{ guildId: string }>;
}) {
  const { guildId } = await params;
  await requireGuildAccess(guildId);
  const t = await getT();
  const session = await getServerSession(authOptions);

  let textChannels: ChannelPickOption[] = [];
  let loadError: string | null = null;

  if (session?.accessToken) {
    try {
      textChannels = await fetchGuildTextChannels(session.accessToken, guildId);
    } catch (e) {
      loadError =
        e instanceof Error ? e.message : t("moderation.errors.loadChannels");
    }
  }

  const guild = new Guild(guildId);
  const report = normalizeForm(
    await guild.get("moderation.forms.report"),
    "report",
  );
  const appeal = normalizeForm(
    await guild.get("moderation.forms.appeal"),
    "appeal",
  );

  return (
    <Column gap="24">
      <PageHeader
        title={t("moderation.forms.title")}
        description={t("moderation.forms.description")}
      />

      {loadError &&
        (loadError === DISCORD_SESSION_EXPIRED_ERROR ? (
          <Feedback
            tone="danger"
            title={t("moderation.errors.sessionExpiredTitle")}
            description={t("moderation.errors.sessionExpiredText")}
          />
        ) : (
          <Feedback
            tone="danger"
            title={t("moderation.errors.genericTitle")}
            description={loadError}
          />
        ))}

      <FormsBuilder
        guildId={guildId}
        baseUrl={baseURL}
        defaultReport={report}
        defaultAppeal={appeal}
        textChannels={textChannels}
      />
    </Column>
  );
}
