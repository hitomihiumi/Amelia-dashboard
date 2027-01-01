import React from "react";
import { requireSiteAdminPage } from "@/lib/admin/access";
import { Column } from "@once-ui-system/core";
import { AdminPage } from "@/components/admin/AdminPage";
import { getAiGlobalConfig, listAiRestrictions, listPremiumGuilds } from "@/lib/admin/ai";
import { getT } from "@/i18n/server";
import { AiLimitsForm } from "./AiLimitsForm";
import { PremiumPanel } from "./PremiumPanel";
import { RestrictionsPanel } from "./RestrictionsPanel";

export const dynamic = "force-dynamic";

export default async function AdminAiPage() {
  await requireSiteAdminPage();
  const t = await getT();
  const [config, guilds, restrictions] = await Promise.all([
    getAiGlobalConfig(),
    listPremiumGuilds(),
    listAiRestrictions(),
  ]);

  return (
    <AdminPage title={t("adminAi.title")} description={t("adminAi.description")}>
      <Column fillWidth gap="24" paddingBottom="80">
        <AiLimitsForm config={config} />
        <PremiumPanel guilds={guilds} />
        <RestrictionsPanel restrictions={restrictions} />
      </Column>
    </AdminPage>
  );
}
