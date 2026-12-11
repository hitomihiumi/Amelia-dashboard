import { Column } from "@once-ui-system/core";
import { PageHeader } from "@/components/layout/PageHeader";
import { getT } from "@/i18n/server";
import { readRpgSettings } from "@/lib/community/boss";
import { RpgForm } from "./RpgForm";

export default async function RpgPage({ params }: { params: Promise<{ guildId: string }> }) {
  const t = await getT();
  const { guildId } = await params;
  const settings = await readRpgSettings(guildId);

  return (
    <Column gap="24">
      <PageHeader
        eyebrow={t("settings.nav.engagement")}
        title={t("rpg.title")}
        description={t("rpg.description")}
      />
      <RpgForm guildId={guildId} defaultSettings={settings} />
    </Column>
  );
}
