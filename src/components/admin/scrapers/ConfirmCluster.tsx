"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, useToast } from "@once-ui-system/core";
import { useT } from "@/i18n/client";
import { confirmScraperCluster } from "@/app/admin/scrapers/actions";

export function ConfirmCluster({ clusterId }: { clusterId: string }) {
  const t = useT();
  const router = useRouter();
  const { addToast } = useToast();
  const [busy, setBusy] = useState(false);
  const [, startRefresh] = useTransition();

  const confirm = async () => {
    setBusy(true);
    try {
      const result = await confirmScraperCluster({ clusterId });
      if (result.ok) {
        addToast({
          variant: "success",
          message: t("adminScrapers.cluster.confirmedAll", { count: result.count }),
        });
        startRefresh(() => router.refresh());
      } else {
        addToast({ variant: "danger", message: result.error });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button size="s" variant="secondary" loading={busy} onClick={confirm}>
      {t("adminScrapers.cluster.confirmAll")}
    </Button>
  );
}
