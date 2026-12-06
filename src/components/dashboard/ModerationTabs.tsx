"use client";

import { PageTabs } from "@once-ui-system/core";
import { usePathname } from "next/navigation";
import { useT } from "@/i18n/client";

/** The moderation pages as tabs above the page, instead of six entries in the sidebar. */
export function ModerationTabs({ guildId }: { guildId: string }) {
  const t = useT();
  const pathname = usePathname();
  const base = `/dashboard/${guildId}/moderation`;

  const tabs = [
    { href: base, label: t("settings.nav.moderationSettings"), prefixIcon: "navModeration" },
    { href: `${base}/forms`, label: t("settings.nav.moderationForms"), prefixIcon: "navForms" },
    { href: `${base}/queue`, label: t("settings.nav.moderationQueue"), prefixIcon: "navQueue" },
    { href: `${base}/cases`, label: t("settings.nav.moderationCases"), prefixIcon: "navCases" },
    { href: `${base}/audit`, label: t("settings.nav.moderationAudit"), prefixIcon: "navAudit" },
    {
      href: `${base}/scrapers`,
      label: t("settings.nav.moderationScrapers"),
      prefixIcon: "navScrapers",
    },
  ] as const;

  const current =
    tabs.find((tab) => tab.href !== base && pathname.startsWith(tab.href))?.href ?? base;

  return (
    <PageTabs aria-label={t("settings.nav.moderation")} tabs={tabs} value={current} fillWidth />
  );
}
