import React from "react";
import { requireSiteAdminPage } from "@/lib/admin/access";
import { Button, Column, Row, Text } from "@once-ui-system/core";
import { AdminCard, AdminPage } from "@/components/admin/AdminPage";
import { ImportForm } from "@/components/admin/scrapers/ImportForm";
import { RollbackImport } from "@/components/admin/scrapers/RollbackImport";
import { prisma } from "@/lib/db/db";
import { IMPORT_MAX } from "@/lib/antiScraper/recount";
import { getFormatters, getT } from "@/i18n/server";

export const dynamic = "force-dynamic";

export default async function AdminScraperImportPage() {
  await requireSiteAdminPage();
  const t = await getT();
  const { number, dateTime } = await getFormatters();
  const imports = await prisma.scraperImport
    .findMany({ orderBy: { createdAt: "desc" }, take: 50 })
    .catch(() => []);

  return (
    <AdminPage
      title={t("adminScrapers.import.title")}
      description={t("adminScrapers.import.description")}
      actions={
        <Button href="/admin/scrapers" variant="secondary" prefixIcon="chevronLeft">
          {t("adminScrapers.detail.back")}
        </Button>
      }
    >
      <AdminCard>
        <ImportForm max={IMPORT_MAX} />
      </AdminCard>

      <AdminCard gap="8">
        <Text textVariant="heading-strong-s" as="h2">
          {t("adminScrapers.import.history")}
        </Text>
        {imports.length === 0 ? (
          <Text textVariant="body-default-s" onBackground="neutral-weak">
            {t("adminScrapers.import.empty")}
          </Text>
        ) : (
          imports.map((item) => (
            <Row
              key={item.id}
              fillWidth
              gap="16"
              vertical="center"
              wrap
              paddingY="12"
              style={{ borderTop: "1px solid var(--neutral-alpha-weak)" }}
            >
              <Column gap="2" flex={1} minWidth={0} style={{ minWidth: "14rem" }}>
                <Text textVariant="body-strong-s" style={{ overflowWrap: "anywhere" }}>
                  {item.source}
                </Text>
                <Text textVariant="body-default-xs" onBackground="neutral-weak">
                  {[
                    `${t("adminScrapers.import.columns.accounts")}: ${number(item.count)}`,
                    `${t("adminScrapers.import.columns.weight")}: ${item.weight}`,
                    `${t("adminScrapers.import.columns.by")}: ${item.createdBy}`,
                    dateTime(item.createdAt),
                  ].join(" · ")}
                </Text>
                {item.note && (
                  <Text textVariant="body-default-xs" onBackground="neutral-weak">
                    {item.note}
                  </Text>
                )}
              </Column>
              <RollbackImport id={item.id} />
            </Row>
          ))
        )}
      </AdminCard>
    </AdminPage>
  );
}
