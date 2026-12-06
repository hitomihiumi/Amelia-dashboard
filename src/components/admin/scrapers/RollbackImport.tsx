"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Dialog, Row, useToast } from "@once-ui-system/core";
import { useT } from "@/i18n/client";
import { rollbackScraperImport } from "@/app/admin/scrapers/import/actions";

export function RollbackImport({ id }: { id: string }) {
  const t = useT();
  const router = useRouter();
  const { addToast } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [, startRefresh] = useTransition();

  const rollback = async () => {
    setBusy(true);
    try {
      const result = await rollbackScraperImport({ id });
      if (result.ok) {
        addToast({ variant: "success", message: t("adminScrapers.import.rolledBack") });
        setOpen(false);
        startRefresh(() => router.refresh());
      } else {
        addToast({ variant: "danger", message: result.error });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button size="s" variant="tertiary" onClick={() => setOpen(true)}>
        {t("adminScrapers.import.rollback")}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("adminScrapers.import.rollback")}
        description={t("adminScrapers.import.rollbackConfirm")}
        footer={
          <Row gap="8" horizontal="end" fillWidth>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t("common.actions.cancel")}
            </Button>
            <Button variant="danger" loading={busy} onClick={rollback}>
              {t("adminScrapers.import.rollback")}
            </Button>
          </Row>
        }
      />
    </>
  );
}
