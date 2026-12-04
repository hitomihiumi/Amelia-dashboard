import React from "react";
import { Text } from "@once-ui-system/core";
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
  searchParams: Promise<{ q?: Param; filter?: Param; sort?: Param; page?: Param }>;
}) {
  const t = await getT();
  const { number } = await getFormatters();
  const params = await searchParams;

  const filter: ScraperFilter =
    SCRAPER_FILTERS.find((value) => value === first(params.filter)) ?? "queue";
  const sort: ScraperSort = SCRAPER_SORTS.find((value) => value === first(params.sort)) ?? "score";
  const search = first(params.q)?.trim().slice(0, 100) ?? "";
  const page = Math.max(1, Number(first(params.page)) || 1);

  const overview = await getScrapersOverview({ filter, sort, search, page }).catch((error) => {
    console.error("[Admin Scrapers]:", error);
    return null;
  });

  if (!overview) {
    return (
      <AdminPage title={t("adminScrapers.title")} description={t("adminScrapers.description")}>
        <AdminCard>
          <Text variant="body-default-s">{t("adminScrapers.unavailable")}</Text>
        </AdminCard>
      </AdminPage>
    );
  }

  const pageHref = (target: number) => {
    const next = new URLSearchParams();
    if (search) next.set("q", search);
    if (filter !== "queue") next.set("filter", filter);
    if (sort !== "score") next.set("sort", sort);
    if (target > 1) next.set("page", String(target));
    const text = next.toString();
    return text ? `/admin/scrapers?${text}` : "/admin/scrapers";
  };

  return (
    <AdminPage title={t("adminScrapers.title")} description={t("adminScrapers.description")}>
      <Tiles
        items={(["queue", "appeals", "suspected", "confirmed", "cleared"] as const).map((key) => ({
          label: t(`adminScrapers.counts.${key}`),
          value: number(overview.counts[key]),
        }))}
      />
      <ScrapersFilters search={search} filter={filter} sort={sort} />
      <ScraperList overview={overview} pageHref={pageHref} />
    </AdminPage>
  );
}
