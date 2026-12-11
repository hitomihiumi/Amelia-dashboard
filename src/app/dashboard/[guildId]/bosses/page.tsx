import { Column } from "@once-ui-system/core";
import { PageHeader } from "@/components/layout/PageHeader";
import { getT } from "@/i18n/server";
import { listBossDefs, readBossSettings } from "@/lib/community/boss";
import { Guild } from "@/lib/db/Guild";
import { BOSS_LIMITS } from "@/lib/db/types/Boss";
import { isPremiumActive } from "@/lib/db/types";
import { BossesForm } from "./BossesForm";

export default async function BossesPage({ params }: { params: Promise<{ guildId: string }> }) {
  const t = await getT();
  const { guildId } = await params;
  const [settings, defs, premium] = await Promise.all([
    readBossSettings(guildId),
    listBossDefs(guildId),
    new Guild(guildId).get("premium"),
  ]);
  const premiumActive = isPremiumActive(premium);

  return (
    <Column gap="24">
      <PageHeader
        eyebrow={t("settings.nav.engagement")}
        title={t("bosses.title")}
        description={t("bosses.description")}
      />
      <BossesForm
        guildId={guildId}
        builtin={settings.builtin}
        defs={defs}
        limit={premiumActive ? BOSS_LIMITS.customBosses.premium : BOSS_LIMITS.customBosses.free}
        premium={premiumActive}
      />
    </Column>
  );
}
