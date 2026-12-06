"use client";

import React, { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Column,
  Input,
  Row,
  SegmentedControl,
  Text,
  Textarea,
  useToast,
} from "@once-ui-system/core";
import { useT } from "@/i18n/client";
import { IMPORT_WEIGHTS } from "@/lib/db/types/AntiScraper";
import { importScraperList } from "@/app/admin/scrapers/import/actions";

/** Every Discord id in a pasted text, whatever the format (lines, CSV, JSON). */
function idsIn(text: string): string[] {
  return [...new Set(text.match(/\b\d{17,20}\b/g) ?? [])];
}

export function ImportForm({ max }: { max: number }) {
  const t = useT();
  const router = useRouter();
  const { addToast } = useToast();
  const [source, setSource] = useState("");
  const [note, setNote] = useState("");
  const [weight, setWeight] = useState<number>(40);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [, startRefresh] = useTransition();

  const ids = useMemo(() => idsIn(text), [text]);
  const valid = source.trim().length >= 2 && ids.length > 0 && ids.length <= max;

  const loadFile = async (file: File | undefined) => {
    if (file) setText(await file.text());
  };

  const submit = async () => {
    setBusy(true);
    try {
      const result = await importScraperList({ source, note, weight, ids });
      if (result.ok) {
        addToast({
          variant: "success",
          message: t("adminScrapers.import.done", { added: result.added, updated: result.updated }),
        });
        setText("");
        setNote("");
        startRefresh(() => router.refresh());
      } else {
        addToast({ variant: "danger", message: result.error });
      }
    } catch {
      addToast({ variant: "danger", message: t("adminScrapers.errors.saveFailed") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Column gap="16">
      <Column gap="4">
        <Input
          id="import-source"
          label={t("adminScrapers.import.source")}
          value={source}
          maxLength={200}
          onChange={(event) => setSource(event.target.value)}
        />
        <Text textVariant="body-default-xs" onBackground="neutral-weak">
          {t("adminScrapers.import.sourceHint")}
        </Text>
      </Column>
      <Input
        id="import-note"
        label={t("adminScrapers.import.note")}
        value={note}
        maxLength={500}
        onChange={(event) => setNote(event.target.value)}
      />
      <Column gap="8">
        <Text textVariant="label-default-s">{t("adminScrapers.import.weight")}</Text>
        <SegmentedControl
          fillWidth={false}
          aria-label={t("adminScrapers.import.weight")}
          value={String(weight)}
          onValueChange={(value) => setWeight(Number(value))}
          buttons={IMPORT_WEIGHTS.map((value) => ({
            value: String(value),
            label: t(`adminScrapers.import.weights.w${value}`),
          }))}
        />
        <Text textVariant="body-default-xs" onBackground="neutral-weak">
          {t("adminScrapers.import.weightHint")}
        </Text>
      </Column>
      <Column gap="4">
        <Textarea
          id="import-ids"
          label={t("adminScrapers.import.ids")}
          lines={8}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Row gap="12" vertical="center" wrap horizontal="between">
          <Text textVariant="body-default-xs" onBackground="neutral-weak">
            {t("adminScrapers.import.idsHint")}
          </Text>
          <Text textVariant="label-strong-s">
            {t("adminScrapers.import.parsed", { count: ids.length })}
          </Text>
        </Row>
        <label>
          <Text textVariant="label-default-s" onBackground="brand-weak" style={{ cursor: "pointer" }}>
            {t("adminScrapers.import.file")}
          </Text>
          <input
            type="file"
            accept=".txt,.csv,.json,text/plain,text/csv,application/json"
            style={{ display: "none" }}
            onChange={(event) => loadFile(event.target.files?.[0])}
          />
        </label>
      </Column>
      <Row>
        <Button onClick={submit} disabled={!valid || busy} loading={busy}>
          {t("adminScrapers.import.submit")}
        </Button>
      </Row>
    </Column>
  );
}
