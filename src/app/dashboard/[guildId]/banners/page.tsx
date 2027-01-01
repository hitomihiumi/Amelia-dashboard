import { PageHeader } from "@/components/layout/PageHeader";
import { requireGuildAccess } from "@/lib/dashboard/access";
import { getT } from "@/i18n/server";
import { normalizeBannerSettings } from "@/lib/banners/normalize";
import { loadBannerContext } from "@/lib/banners/server";
import { Guild } from "@/lib/db/Guild";
import { Column } from "@once-ui-system/core";
import { BannersForm } from "./BannersForm";

export default async function BannersSettingsPage({
  params,
}: {
  params: Promise<{ guildId: string }>;
}) {
  const t = await getT();
  const { guildId } = await params;
  await requireGuildAccess(guildId);

  const [stored, context] = await Promise.all([
    new Guild(guildId).get("utils.banners"),
    loadBannerContext(guildId),
  ]);

  return (
    <Column gap="24">
      <PageHeader
        eyebrow={t("settings.nav.utils")}
        title={t("banners.title")}
        description={t("banners.description")}
      />
      <BannersForm
        guildId={guildId}
        defaultSettings={normalizeBannerSettings(stored)}
        context={context}
      />
    </Column>
  );
}
