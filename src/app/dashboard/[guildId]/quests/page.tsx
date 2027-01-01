import { Column } from "@once-ui-system/core";
import { requireGuildAccess } from "@/lib/dashboard/access";
import { PageHeader } from "@/components/layout/PageHeader";
import { getT } from "@/i18n/server";
import { readCommunitySettings } from "@/lib/community/settings";
import { QuestsForm } from "./QuestsForm";

export default async function QuestsPage({ params }: { params: Promise<{ guildId: string }> }) {
  const t = await getT();
  const { guildId } = await params;
  await requireGuildAccess(guildId);
  const { quests } = await readCommunitySettings(guildId);

  return (
    <Column gap="24">
      <PageHeader
        eyebrow={t("settings.nav.engagement")}
        title={t("quests.title")}
        description={t("quests.description")}
      />
      <QuestsForm guildId={guildId} defaultSettings={quests} />
    </Column>
  );
}
