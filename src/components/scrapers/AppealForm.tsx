"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Checkbox, Column, Text, Textarea, useToast } from "@once-ui-system/core";
import { useT } from "@/i18n/client";
import { submitScraperAppeal } from "@/app/(main)/profile/standing/actions";

interface Props {
  evidence: { id: string; label: string }[];
  min: number;
  max: number;
}

export function AppealForm({ evidence, min, max }: Props) {
  const t = useT();
  const router = useRouter();
  const { addToast } = useToast();
  const [text, setText] = useState("");
  const [disputed, setDisputed] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [, startRefresh] = useTransition();

  const length = text.trim().length;
  const valid = length >= min && length <= max;

  const toggle = (id: string) =>
    setDisputed((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );

  const submit = async () => {
    setBusy(true);
    try {
      const result = await submitScraperAppeal({ text, evidenceIds: disputed });
      if (result.ok) {
        addToast({ variant: "success", message: t("scrapers.standing.appeal.sent") });
        setText("");
        setDisputed([]);
        startRefresh(() => router.refresh());
      } else {
        addToast({ variant: "danger", message: result.error });
      }
    } catch {
      addToast({ variant: "danger", message: t("scrapers.standing.errors.failed") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Column gap="16">
      {evidence.length > 0 && (
        <Column gap="8">
          <Text textVariant="label-strong-s">{t("scrapers.standing.appeal.disputeLabel")}</Text>
          {evidence.map((item) => (
            <Checkbox
              key={item.id}
              id={`dispute-${item.id}`}
              label={item.label}
              checked={disputed.includes(item.id)}
              onCheckedChange={() => toggle(item.id)}
            />
          ))}
        </Column>
      )}
      <Column gap="4">
        <Textarea
          id="appeal-text"
          label={t("scrapers.standing.appeal.text")}
          lines={6}
          value={text}
          maxLength={max}
          onChange={(event) => setText(event.target.value)}
        />
        <Text textVariant="body-default-xs" onBackground="neutral-weak">
          {t("scrapers.standing.appeal.textHint", { min, max })} · {length}/{max}
        </Text>
      </Column>
      <Button onClick={submit} disabled={!valid || busy} loading={busy}>
        {t("scrapers.standing.appeal.submit")}
      </Button>
    </Column>
  );
}
