import React from "react";
import { Column, Row, Tag } from "@once-ui-system/core";
import { Reveal } from "@/components/layout/Reveal";
import type { StatusSnapshot } from "@/lib/status/status";
import { STATUS_TONE } from "@/lib/admin/defaults";
import { AdminPage } from "@/components/admin/AdminPage";
import { getT } from "@/i18n/server";
import { AttentionPanel } from "./AttentionPanel";
import { QuickActions } from "./QuickActions";
import { RecentPosts } from "./RecentPosts";
import { ServicesPanel } from "./ServicesPanel";
import { StatTiles } from "./StatTiles";
import { StatusDot } from "./primitives";
import type { DraftPost, OpenIncident, PublishedPost } from "./types";
import styles from "./Overview.module.scss";

export interface OverviewData {
  adminName: string;
  snapshot: StatusSnapshot;
  maintenance: boolean;
  incidents: OpenIncident[];
  incidentCount: number;
  drafts: DraftPost[];
  draftCount: number;
  recent: PublishedPost[];
}

/** The control-room view: numbers on top, then what needs attention and where to go next. */
export async function OverviewDashboard({ data }: { data: OverviewData }) {
  const t = await getT();
  const tone = STATUS_TONE[data.snapshot.overall];

  // Panels fade in one after another, after the tiles above them.
  const reveal = (index: number) => 4 + index;

  return (
    <AdminPage
      title={t("admin.overview.welcome", { name: data.adminName })}
      description={t("admin.overview.subtitle")}
      actions={
        <Tag tone={tone} size="l">
          <Row gap="8" vertical="center">
            <StatusDot tone={tone} />
            {t(`admin.overview.overall.${data.snapshot.overall}`)}
          </Row>
        </Tag>
      }
    >
      <StatTiles metrics={data.snapshot.metrics} />

      <Column gap="16" className={styles.body}>
        <Column className={styles.column}>
          <Reveal fillWidth className={styles.orderServices} index={reveal(0)}>
            <ServicesPanel snapshot={data.snapshot} />
          </Reveal>
          <Reveal fillWidth className={styles.orderRecent} index={reveal(2)}>
            <RecentPosts posts={data.recent} />
          </Reveal>
        </Column>
        <Column className={styles.column}>
          <Reveal fillWidth className={styles.orderAttention} index={reveal(1)}>
            <AttentionPanel
              maintenance={data.maintenance}
              incidents={data.incidents}
              incidentCount={data.incidentCount}
              drafts={data.drafts}
              draftCount={data.draftCount}
            />
          </Reveal>
          <Reveal fillWidth className={styles.orderActions} index={reveal(3)}>
            <QuickActions />
          </Reveal>
        </Column>
      </Column>
    </AdminPage>
  );
}
