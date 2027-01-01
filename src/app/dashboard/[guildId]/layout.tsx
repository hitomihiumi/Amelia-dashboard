import { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { UnsavedChangesProvider } from "@/contexts/UnsavedChangesContext";
import { DiscordPreviewProvider } from "@/contexts/DiscordPreviewContext";
import { UnsavedNavigationGuard } from "@/components/layout/UnsavedNavigationGuard";
import { UnsavedBar } from "@/components/layout/UnsavedBar";
import { requireGuildAccess } from "@/lib/dashboard/access";
import { getBotPreviewIdentity } from "@/lib/discord/bot-preview";
import { Guild } from "@/lib/db/Guild";
import { isPremiumActive } from "@/lib/db/types";
import { SettingsBar } from "@/components/dashboard/SettingsBar";

export default async function GuildDashboardLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ guildId: string }>;
}) {
  const resolvedParams = await params;
  const guildId = resolvedParams.guildId;

  // The bot identity does not depend on the access check, so both run at once.
  const botIdentityPromise = getBotPreviewIdentity();
  const access = await requireGuildAccess(guildId);

  const botIdentity = await botIdentityPromise;
  const premiumActive = isPremiumActive(await new Guild(guildId).get("premium"));

  return (
    <UnsavedChangesProvider>
      <DiscordPreviewProvider
        value={{
          ...botIdentity,
          guildId,
          guildName: access.guildName,
          guildIconUrl: access.guildIconUrl,
        }}
      >
        <UnsavedNavigationGuard />
        <AppShell
          sidebar={<SettingsBar access={access} guildId={guildId} premiumLocked={!premiumActive} />}
          contentMaxWidth="76rem"
        >
          {children}
        </AppShell>
        <UnsavedBar />
      </DiscordPreviewProvider>
    </UnsavedChangesProvider>
  );
}
