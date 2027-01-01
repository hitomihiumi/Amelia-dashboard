import React from "react";
import { requireSiteAdminPage } from "@/lib/admin/access";
import { notFound } from "next/navigation";
import { Button } from "@once-ui-system/core";
import { AdminPage } from "@/components/admin/AdminPage";
import { ScraperDetailView } from "@/components/admin/scrapers/ScraperDetailView";
import { getScraperDetail } from "@/lib/admin/scrapers";
import { getT } from "@/i18n/server";

export const dynamic = "force-dynamic";

export default async function AdminScraperPage({
  params,
}: { params: Promise<{ userId: string }> }) {
  await requireSiteAdminPage();
  const t = await getT();
  const { userId } = await params;
  if (!/^\d{15,22}$/.test(userId)) notFound();

  const account = await getScraperDetail(userId).catch((error) => {
    console.error("[Admin Scraper]:", error);
    return null;
  });
  if (!account) notFound();

  return (
    <AdminPage
      title={t("adminScrapers.title")}
      actions={
        <Button href="/admin/scrapers" variant="secondary" prefixIcon="chevronLeft">
          {t("adminScrapers.detail.back")}
        </Button>
      }
    >
      <ScraperDetailView account={account} />
    </AdminPage>
  );
}
