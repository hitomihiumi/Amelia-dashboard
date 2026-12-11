"use client";

import { Avatar, Column, Text } from "@once-ui-system/core";
import { getGuildAccessForDashboard } from "@/lib/discord/guilds-api";
import { useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import type { IconName } from "@/resources/icons";
import { AppSidebar, type SidebarGroup } from "@/components/layout/AppSidebar";
import styles from "@/components/layout/AppSidebar.module.scss";

interface SettingsBarProps {
  access: Awaited<ReturnType<typeof getGuildAccessForDashboard>>;
  guildId: string;
  /** The server has no active premium: paid pages get a lock. */
  premiumLocked?: boolean;
}

interface NavEntry {
  /** Path below /dashboard/{guildId}; empty for the overview. */
  path: string;
  icon: IconName;
  label: MessageKey;
  exact?: boolean;
  premium?: boolean;
}

interface NavGroup {
  label: MessageKey;
  items: NavEntry[];
}

const NAV: NavGroup[] = [
  {
    label: "settings.nav.manage",
    items: [
      { path: "", icon: "navGeneral", label: "settings.nav.general", exact: true },
      { path: "/moderation", icon: "navModeration", label: "settings.nav.moderation" },
      { path: "/commands", icon: "navCommands", label: "settings.nav.commands" },
    ],
  },
  {
    label: "settings.nav.engagement",
    items: [
      { path: "/economy", icon: "navEconomy", label: "settings.nav.economy" },
      { path: "/shop", icon: "navShop", label: "settings.nav.shop" },
      { path: "/transfers", icon: "navTransfers", label: "settings.nav.transfers" },
      { path: "/quests", icon: "navQuests", label: "settings.nav.quests" },
      { path: "/marriage", icon: "navMarriage", label: "settings.nav.marriage" },
      { path: "/rpg", icon: "navRpg", label: "settings.nav.rpg" },
      { path: "/boss", icon: "navBoss", label: "settings.nav.boss" },
      { path: "/bosses", icon: "navBosses", label: "settings.nav.bosses" },
      { path: "/levels", icon: "navLevels", label: "settings.nav.leveling" },
    ],
  },
  {
    label: "settings.nav.utils",
    items: [
      { path: "/private", icon: "navPrivate", label: "settings.nav.privateRooms" },
      { path: "/games", icon: "navGames", label: "settings.nav.games" },
      { path: "/banners", icon: "navBanners", label: "settings.nav.banners" },
      { path: "/ai", icon: "navAi", label: "settings.nav.ai", premium: true },
    ],
  },
  {
    label: "settings.nav.interactions",
    items: [
      { path: "/components", icon: "navComponents", label: "settings.nav.components" },
      { path: "/scenarios", icon: "navScenarios", label: "settings.nav.scenarios" },
      { path: "/send", icon: "navSend", label: "settings.nav.send" },
    ],
  },
];

export const SettingsBar = ({ access, guildId, premiumLocked }: SettingsBarProps) => {
  const t = useT();
  const base = `/dashboard/${guildId}`;

  const groups: SidebarGroup[] = NAV.map((group) => ({
    id: group.label,
    label: t(group.label),
    items: group.items.map((entry) => ({
      href: base + entry.path,
      icon: entry.icon,
      label: t(entry.label),
      exact: entry.exact,
      locked: entry.premium && premiumLocked,
    })),
  }));

  return (
    <AppSidebar
      mobileTitle={access.guildName ?? guildId}
      navLabel={access.guildName ?? guildId}
      groups={groups}
      footerLink={{ href: "/dashboard", icon: "navBack", label: t("settings.nav.backToList") }}
      header={
        <>
          <Avatar src={access.guildIconUrl || undefined} size={"l"} />
          <Column style={{ minWidth: 0 }} gap="2">
            <Text textVariant="heading-strong-s" className={styles.truncate}>
              {access.guildName}
            </Text>
            <Text
              textVariant="body-default-xs"
              onBackground="neutral-weak"
              className={styles.truncate}
            >
              {guildId}
            </Text>
          </Column>
        </>
      }
    />
  );
};
