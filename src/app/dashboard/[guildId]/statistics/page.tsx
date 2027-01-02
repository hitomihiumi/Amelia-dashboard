import { Column, EmptyState } from "@once-ui-system/core";
import { PeriodSwitch } from "@/components/dashboard/statistics/PeriodSwitch";
import { StatisticsView } from "@/components/dashboard/statistics/StatisticsView";
import { PageHeader } from "@/components/layout/PageHeader";
import { Reveal } from "@/components/layout/Reveal";
import { getT } from "@/i18n/server";
import { requireGuildAccess } from "@/lib/dashboard/access";
import { PERIODS, getGuildStatistics, parsePeriod } from "@/lib/dashboard/statistics";

export default async function StatisticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ guildId: string }>;
  searchParams: Promise<{ days?: string | string[] }>;
}) {
  const { guildId } = await params;
  await requireGuildAccess(guildId);

  const t = await getT();
  const days = parsePeriod((await searchParams).days);

  let failed = false;
  const statistics = await getGuildStatistics(guildId, days).catch((error) => {
    console.error("[Statistics]:", error);
    failed = true;
    return null;
  });

  return (
    <Column gap="24">
      <PageHeader
        eyebrow={t("settings.nav.manage")}
        title={t("statistics.title")}
        description={t("statistics.description")}
        actions={<PeriodSwitch value={days} periods={PERIODS} />}
      />

      <Reveal index={1} fillWidth>
        {statistics ? (
          <StatisticsView statistics={statistics} />
        ) : (
          <EmptyState
            icon="navStatistics"
            title={t("statistics.empty.title")}
            description={t(failed ? "statistics.unavailable" : "statistics.empty.text")}
          />
        )}
      </Reveal>
    </Column>
  );
}
