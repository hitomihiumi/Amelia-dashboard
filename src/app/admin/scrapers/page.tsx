import React from "react";
import { requireSiteAdminPage } from "@/lib/admin/access";
import { Button, Row, Text } from "@once-ui-system/core";
import { AdminCard, AdminPage } from "@/components/admin/AdminPage";
import { Tiles } from "@/components/admin/servers/Tiles";
import { ScraperList } from "@/components/admin/scrapers/ScraperList";
import { ScrapersFilters } from "@/components/admin/scrapers/ScrapersFilters";
import {
  SCRAPER_FILTERS,
  SCRAPER_SORTS,
  type ScraperFilter,
  type ScraperSort,
  getScrapersOverview,
} from "@/lib/admin/scrapers";
import { getFormatters, getT } from "@/i18n/server";

export const dynamic = "force-dynamic";

type Param = string | string[] | undefined;
const first = (value: Param) => (Array.isArray(value) ? value[0] : value);

export default async function AdminScrapersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: Param; filter?: Param; sort?: Param; page?: Param; cluster?: Param }>;
}) {
  await requireSiteAdminPage();
  const t = await getT();
  const { number } = await getFormatters();
  const params = await searchParams;

  const filter: ScraperFilter =
    SCRAPER_FILTERS.find((value) => value === first(params.filter)) ?? "queue";
  const sort: ScraperSort = SCRAPER_SORTS.find((value) => value === first(params.sort)) ?? "score";
  const search = first(params.q)?.trim().slice(0, 100) ?? "";
  const page = Math.max(1, Number(first(params.page)) || 1);
  const cluster = first(params.cluster)?.slice(0, 200) || null;

  const overview = await getScrapersOverview({
    filter: cluster ? "all" : filter,
    sort,
    search,
    page,
    cluster,
  }).catch((error) => {
    console.error("[Admin Scrapers]:", error);
    return null;
  });

  if (!overview) {
    return (
      <AdminPage title={t("adminScrapers.title")} description={t("adminScrapers.description")}>
        <AdminCard>
          <Text textVariant="body-default-s">{t("adminScrapers.unavailable")}</Text>
        </AdminCard>
      </AdminPage>
    );
  }

  const pageHref = (target: number) => {
    const next = new URLSearchParams();
    if (search) next.set("q", search);
    if (filter !== "queue") next.set("filter", filter);
    if (sort !== "score") next.set("sort", sort);
    if (cluster) next.set("cluster", cluster);
    if (target > 1) next.set("page", String(target));
    const text = next.toString();
    return text ? `/admin/scrapers?${text}` : "/admin/scrapers";
  };

  return (
    <AdminPage
      title={t("adminScrapers.title")}
      description={t("adminScrapers.description")}
      actions={
        <Button href="/admin/scrapers/import" variant="secondary" prefixIcon="plus">
          {t("adminScrapers.import.button")}
        </Button>
      }
    >
      <Tiles
        items={(["queue", "appeals", "suspected", "confirmed", "cleared"] as const).map((key) => ({
          label: t(`adminScrapers.counts.${key}`),
          value: number(overview.counts[key]),
        }))}
      />
      {cluster ? (
        <Row gap="12" vertical="center" wrap>
          <Text textVariant="label-strong-s">{t("adminScrapers.cluster.filtered")}</Text>
          <Button href="/admin/scrapers?filter=all" size="s" variant="secondary">
            {t("adminScrapers.cluster.showAll")}
          </Button>
        </Row>
      ) : (
        <ScrapersFilters search={search} filter={filter} sort={sort} />
      )}
      <ScraperList overview={overview} pageHref={pageHref} />
    </AdminPage>
  );
}
