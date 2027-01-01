import React from "react";
import { requireGuildAccess } from "@/lib/dashboard/access";
import { getServerSession } from "next-auth";
import { Column, Feedback } from "@once-ui-system/core";
import { PageHeader } from "@/components/layout/PageHeader";
import { authOptions } from "@/lib/auth";
import { Guild } from "@/lib/db/Guild";
import { prisma } from "@/lib/db/db";
import { fetchGuildTextChannels } from "@/lib/discord/channels-api";
import { fetchGuildRoles } from "@/lib/discord/roles-api";
import type { DiscordRole } from "@/lib/discord/role-style";
import { DISCORD_SESSION_EXPIRED_ERROR } from "@/lib/auth-errors";
import type { ChannelPickOption } from "@/lib/discord/channel-type";
import type { AiSettings } from "@/lib/db/types";
import {
  DEFAULT_AI_LIMITS,
  DEFAULT_AI_SETTINGS,
  clampLimits,
  isPremiumActive,
  normalizeAiOptions,
} from "@/lib/db/types";
import { getAiGlobalConfig } from "@/lib/admin/ai";
import { getT } from "@/i18n/server";
import { AiForm } from "./AiForm";

export default async function AiPage({ params }: { params: Promise<{ guildId: string }> }) {
  const { guildId } = await params;
  await requireGuildAccess(guildId);
  const t = await getT();
  const session = await getServerSession(authOptions);

  const guild = new Guild(guildId);
  const premium = await guild.get("premium");

  // The AI chat is a premium feature, handed out by the bot's administrators.
  if (!isPremiumActive(premium)) {
    return (
      <Column gap="24">
        <PageHeader
          eyebrow={t("settings.nav.utils")}
          title={t("ai.title")}
          description={t("ai.description")}
        />
        <Feedback
          tone="info"
          title={t("ai.premium.requiredTitle")}
          description={t("ai.premium.requiredText")}
        />
      </Column>
    );
  }

  let textChannels: ChannelPickOption[] = [];
  let roles: DiscordRole[] = [];
  let loadError: string | null = null;

  if (session?.accessToken) {
    try {
      const [channels, list] = await Promise.all([
        fetchGuildTextChannels(session.accessToken, guildId),
        fetchGuildRoles(session.accessToken, guildId),
      ]);
      textChannels = channels;
      roles = list.map(({ id, name, color }) => ({ id, name, color }));
    } catch (e) {
      loadError = e instanceof Error ? e.message : t("ai.errors.loadChannels");
    }
  }

  const { caps } = await getAiGlobalConfig();
  const raw = ((await guild.get("ai")) ?? {}) as Partial<AiSettings>;

  const settings: AiSettings = {
    ...DEFAULT_AI_SETTINGS,
    ...raw,
    channels: raw.channels ?? [],
    ignore_channels: raw.ignore_channels ?? [],
    roles_allow: raw.roles_allow ?? [],
    roles_deny: raw.roles_deny ?? [],
    // What really applies: a limit above the administrators' ceiling is brought down to it.
    limits: clampLimits({ ...DEFAULT_AI_LIMITS, ...(raw.limits ?? {}) }, caps),
    options: normalizeAiOptions(raw.options),
  };
  const memoryCount = await prisma.aiMemory.count({ where: { guildId } });

  return (
    <Column gap="24">
      <PageHeader
        eyebrow={t("settings.nav.utils")}
        title={t("ai.title")}
        description={t("ai.description")}
      />

      {loadError &&
        (loadError === DISCORD_SESSION_EXPIRED_ERROR ? (
          <Feedback
            tone="danger"
            title={t("settings.shared.sessionExpiredTitle")}
            description={t("settings.shared.sessionExpiredText")}
          />
        ) : (
          <Feedback tone="danger" title={t("ai.errors.genericTitle")} description={loadError} />
        ))}

      <Feedback
        tone="success"
        title={t("ai.premium.activeTitle")}
        description={
          premium.until
            ? t("ai.premium.activeUntil", {
                date: new Date(premium.until).toISOString().slice(0, 10),
              })
            : t("ai.premium.activeForever")
        }
      />

      <AiForm
        guildId={guildId}
        defaultSettings={settings}
        textChannels={textChannels}
        roles={roles}
        caps={caps}
        memoryCount={memoryCount}
      />
    </Column>
  );
}
