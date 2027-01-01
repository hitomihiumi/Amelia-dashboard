import { getT } from "@/i18n/server";
import { requireGuildAccess } from "@/lib/dashboard/access";
import { authOptions } from "@/lib/auth";
import { DISCORD_SESSION_EXPIRED_ERROR } from "@/lib/auth-errors";
import { Guild } from "@/lib/db/Guild";
import { early } from "@/lib/utils";
import type {
  ButtonCustom,
  EmbedCustom,
  ModalCustom,
  ScenarioCustom,
  SelectMenuCustom,
} from "@/lib/db/types";
import { fetchGuildTextChannels } from "@/lib/discord/channels-api";
import type { GuildChannelOption } from "@/lib/discord/channels-api";
import type { DiscordRole } from "@/lib/discord/role-style";
import { fetchGuildRoles } from "@/lib/discord/roles-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { Column, Feedback } from "@once-ui-system/core";
import { getServerSession } from "next-auth";
import { ComponentsManager } from "./ComponentsManager";
import { type ComponentsState, parseComponentsTab } from "./componentsTypes";

export type { ComponentsState };

export default async function ComponentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ guildId: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { guildId } = await params;
  await requireGuildAccess(guildId);
  const { tab } = await searchParams;
  const initialTab = parseComponentsTab(Array.isArray(tab) ? tab[0] : tab);
  const t = await getT();
  const session = await getServerSession(authOptions);

  let roles: DiscordRole[] = [];
  let channels: GuildChannelOption[] = [];
  let loadError: string | null = null;

  // Started first: the database read overlaps with the Discord requests.
  const componentsPromise = early(new Guild(guildId).get("utils.components"));

  if (session?.accessToken) {
    const accessToken = session.accessToken;
    // Roles and channels are independent requests, so they go out together.
    const [rolesResult, channelsResult] = await Promise.allSettled([
      fetchGuildRoles(accessToken, guildId),
      fetchGuildTextChannels(accessToken, guildId),
    ]);
    if (rolesResult.status === "fulfilled") {
      roles = rolesResult.value.map(({ id, name, color }) => ({ id, name, color }));
    } else {
      const e = rolesResult.reason;
      loadError = e instanceof Error ? e.message : t("builder.shared.loadRolesFailed");
    }
    if (channelsResult.status === "fulfilled") {
      channels = channelsResult.value;
    } else if (!loadError) {
      const e = channelsResult.reason;
      loadError = e instanceof Error ? e.message : t("builder.shared.loadChannelsFailed");
    }
  }

  const components = await componentsPromise;
  const initialState: ComponentsState = {
    modals: Array.isArray(components?.modals) ? components.modals : [],
    embed: Array.isArray(components?.embed) ? components.embed : [],
    buttons: Array.isArray(components?.buttons) ? components.buttons : [],
    selectMenus: Array.isArray(components?.selectMenus) ? components.selectMenus : [],
    layouts: Array.isArray(components?.layouts) ? components.layouts : [],
  };
  const scenarios: ScenarioCustom[] = Array.isArray(components?.scenarios)
    ? components.scenarios
    : [];

  return (
    <Column gap="24">
      <PageHeader
        eyebrow={t("settings.nav.interactions")}
        title={t("builder.components.title")}
        description={t("builder.components.subtitle")}
      />

      {loadError &&
        (loadError === DISCORD_SESSION_EXPIRED_ERROR ? (
          <Feedback
            tone="danger"
            title={t("builder.shared.sessionExpiredTitle")}
            description={t("builder.shared.sessionExpiredText")}
          />
        ) : (
          <Feedback
            tone="warning"
            title={t("builder.shared.partialDataTitle")}
            description={loadError}
          />
        ))}

      <ComponentsManager
        guildId={guildId}
        initialState={initialState}
        roles={roles}
        channels={channels}
        scenarios={scenarios}
        initialTab={initialTab}
      />
    </Column>
  );
}
