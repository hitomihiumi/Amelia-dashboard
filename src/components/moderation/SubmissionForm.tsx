"use client";

import React, { useMemo, useState } from "react";
import {
  Button,
  Column,
  Feedback,
  Input,
  NumberInput,
  Row,
  Switch,
  Text,
  Textarea,
  useToast,
} from "@once-ui-system/core";
import { SelectReact } from "@/components/user/SelectReact";
import type { ModerationFormField, ModerationSubmissionKind } from "@/lib/db/types";
import { submitForm } from "@/app/(main)/submit/[guildId]/actions";
import { useFormat, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import type { Translator } from "@/i18n/translate";

export interface AppealableCase {
  id: string;
  caseNumber: number;
  type: string;
  reason: string;
  createdAt: string;
}

export interface SubmissionFormProps {
  guildId: string;
  kind: ModerationSubmissionKind;
  fields: ModerationFormField[];
  requireTarget: boolean;
  anonymous: boolean;
  cases?: AppealableCase[];
}

type FieldValue = string | number | boolean | null;

const CASE_TYPE_KEYS: Record<string, MessageKey> = {
  warn: "site.submit.caseTypes.warn",
  mute: "site.submit.caseTypes.mute",
  kick: "site.submit.caseTypes.kick",
  ban: "site.submit.caseTypes.ban",
  note: "site.submit.caseTypes.note",
  unwarn: "site.submit.caseTypes.unwarn",
  unmute: "site.submit.caseTypes.unmute",
  unban: "site.submit.caseTypes.unban",
  purge: "site.submit.caseTypes.purge",
};

/**
 * Renders the fields an administrator configured in the dashboard and submits
 * them. All values are validated again on the server.
 */
export function SubmissionForm({
  guildId,
  kind,
  fields,
  requireTarget,
  anonymous,
  cases = [],
}: SubmissionFormProps) {
  const t = useT();
  const format = useFormat();
  const { addToast } = useToast();

  const [values, setValues] = useState<Record<string, FieldValue>>(() =>
    Object.fromEntries(fields.map((field) => [field.id, field.type === "boolean" ? false : ""])),
  );
  const [targetId, setTargetId] = useState("");
  const [caseId, setCaseId] = useState(cases[0]?.id ?? "");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const caseOptions = useMemo(
    () =>
      cases.map((entry) => ({
        value: entry.id,
        label: `#${entry.caseNumber} • ${
          CASE_TYPE_KEYS[entry.type] ? t(CASE_TYPE_KEYS[entry.type]) : entry.type
        } • ${format.date(entry.createdAt)}`,
      })),
    [cases, t, format],
  );

  const update = (id: string, value: FieldValue) => setValues((prev) => ({ ...prev, [id]: value }));

  const handleSubmit = async () => {
    setPending(true);

    const result = await submitForm(guildId, kind, {
      answers: values,
      targetId: targetId.trim() || null,
      caseId: caseId || null,
    });

    setPending(false);

    if (result.ok) {
      setDone(result.message);
      return;
    }

    addToast({ variant: "danger", message: result.error });
  };

  if (done) {
    return <Feedback tone="success" title={t("site.submit.form.submittedTitle")} description={done} />;
  }

  return (
    <Column fillWidth gap="20">
      {anonymous && (
        <Feedback
          tone="info"
          title={t("site.submit.form.anonymousTitle")}
          description={t("site.submit.form.anonymousDescription")}
        />
      )}

      {kind === "appeal" && cases.length > 0 && (
        <SelectReact
          id="appeal-case"
          label={t("site.submit.form.caseLabel")}
          options={caseOptions}
          value={caseId}
          onSelect={(value: string) => setCaseId(value)}
        />
      )}

      {kind === "report" && requireTarget && (
        <Input
          id="report-target"
          label={t("site.submit.form.targetLabel")}
          value={targetId}
          onChange={(e) => setTargetId(e.target.value)}
          description={t("site.submit.form.targetDescription")}
        />
      )}

      {fields.map((field) => (
        <FormField
          key={field.id}
          field={field}
          value={values[field.id]}
          onChange={(value) => update(field.id, value)}
        />
      ))}

      {fields.length === 0 && (
        <Feedback
          tone="warning"
          title={t("site.submit.form.noFieldsTitle")}
          description={t("site.submit.form.noFieldsDescription")}
        />
      )}

      <Row fillWidth horizontal="end">
        <Button onClick={handleSubmit} loading={pending} disabled={pending}>
          {t("site.submit.form.send")}
        </Button>
      </Row>
    </Column>
  );
}

function FormField({
  field,
  value,
  onChange,
}: {
  field: ModerationFormField;
  value: FieldValue;
  onChange: (value: FieldValue) => void;
}) {
  const t = useT();
  const label = field.required ? `${field.label} *` : field.label;

  switch (field.type) {
    case "paragraph":
      return (
        <Textarea
          id={field.id}
          label={label}
          description={field.description ?? undefined}
          value={String(value ?? "")}
          lines={5}
          maxLength={field.max ?? 2000}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "number":
      return (
        <NumberInput
          id={field.id}
          label={label}
          description={field.description ?? undefined}
          value={typeof value === "number" ? value : undefined}
          min={field.min ?? undefined}
          max={field.max ?? undefined}
          onValueChange={(next: number) => onChange(next)}
        />
      );

    case "boolean":
      return (
        <Row fillWidth gap="12" vertical="center">
          <Switch checked={value === true} onCheckedChange={() => onChange(!(value === true))} />
          <Column gap="4">
            <Text textVariant="label-default-s">{label}</Text>
            {field.description && (
              <Text textVariant="body-default-xs" onBackground="neutral-weak">
                {field.description}
              </Text>
            )}
          </Column>
        </Row>
      );

    case "select":
      return (
        <SelectReact
          id={field.id}
          label={label}
          description={field.description ?? undefined}
          options={field.options.map((option) => ({
            value: option.value,
            label: option.label,
          }))}
          value={String(value ?? "")}
          onSelect={(next: string) => onChange(next)}
        />
      );

    default:
      return (
        <Input
          id={field.id}
          label={label}
          description={field.description ?? undefined}
          placeholder={field.placeholder ?? undefined}
          value={String(value ?? "")}
          maxLength={field.max ?? 1024}
          onChange={(e) => onChange(e.target.value)}
          validate={
            field.type === "url"
              ? (value: React.ReactNode) => validateLink(t, value)
              : field.type === "message_link"
                ? (value: React.ReactNode) => validateMessageLink(t, value)
                : undefined
          }
        />
      );
  }
}

const validateLink = (t: Translator, url: React.ReactNode) => {
  if (!url) return null;

  const urlRegex = /^https?:\/\/[^\s]+$/;
  if (typeof url !== "string" || !urlRegex.test(url)) {
    return t("site.submit.form.invalidUrl");
  }

  return null;
};

const validateMessageLink = (t: Translator, url: React.ReactNode) => {
  if (!url) return null;

  const urlRegex = /^https?:\/\/(canary|ptb)?\.?discord\.com\/channels\/\d+\/\d+\/\d+$/;
  if (typeof url !== "string" || !urlRegex.test(url)) {
    return t("site.submit.form.invalidMessageLink");
  }

  return null;
};
