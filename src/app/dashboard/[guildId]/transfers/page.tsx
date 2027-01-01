import { Column } from "@once-ui-system/core";
import { requireGuildAccess } from "@/lib/dashboard/access";
import { PageHeader } from "@/components/layout/PageHeader";
import { getT } from "@/i18n/server";
import { readCommunitySettings } from "@/lib/community/settings";
import { TransfersForm } from "./TransfersForm";

export default async function TransfersPage({ params }: { params: Promise<{ guildId: string }> }) {
  const t = await getT();
  const { guildId } = await params;
  await requireGuildAccess(guildId);
  const { transfers } = await readCommunitySettings(guildId);

  return (
    <Column gap="24">
      <PageHeader
        eyebrow={t("settings.nav.engagement")}
        title={t("transfers.title")}
        description={t("transfers.description")}
      />
      <TransfersForm guildId={guildId} defaultSettings={transfers} />
    </Column>
  );
}
