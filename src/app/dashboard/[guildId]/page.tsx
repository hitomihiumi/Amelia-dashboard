import { Guild } from "@/lib/db/Guild";
import { requireGuildAccess } from "@/lib/dashboard/access";
import { GeneralForm } from "./GeneralForm";
import { Column } from "@once-ui-system/core";
import { PageHeader } from "@/components/layout/PageHeader";
import { getT } from "@/i18n/server";

export default async function GeneralSettingsPage({
  params,
}: {
  params: Promise<{ guildId: string }>;
}) {
  const t = await getT();
  const resolvedParams = await params;
  await requireGuildAccess(resolvedParams.guildId);

  const guild = new Guild(resolvedParams.guildId);
  const settings = await guild.get("settings");

  return (
    <Column gap="24">
      <PageHeader
        eyebrow={t("settings.nav.manage")}
        title={t("settings.general.title")}
        description={t("settings.general.description")}
      />

      <GeneralForm
        guildId={resolvedParams.guildId}
        defaultPrefix={settings.prefix}
        defaultLanguage={settings.language}
        defaultColor={settings.color ?? ""}
      />
    </Column>
  );
}
