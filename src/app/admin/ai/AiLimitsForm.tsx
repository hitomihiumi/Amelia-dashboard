"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Feedback, Grid, NumberInput, useToast } from "@once-ui-system/core";
import { useRouter } from "next/navigation";
import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";
import { Section } from "@/components/dashboard/Section";
import { SectionGrid } from "@/components/layout/SectionGrid";
import {
  AI_CAP_BOUNDS,
  AI_QUOTA_BOUNDS,
  type AiGlobalConfig,
  type AiLimits,
  type AiModelQuota,
} from "@/lib/db/types";
import { useT } from "@/i18n/client";
import { updateAiGlobalConfig } from "./actions";

const QUOTA_FIELDS = Object.keys(AI_QUOTA_BOUNDS) as (keyof AiModelQuota)[];
const CAP_FIELDS = Object.keys(AI_CAP_BOUNDS) as (keyof AiLimits)[];

const outOfRange = (value: number, min: number, max: number) =>
  !Number.isInteger(value) || value < min || value > max;

/**
 * Quota of the API key and ceilings for the servers' own limits. Dirty state, save and
 * cancel go through the admin layout's unsaved-changes bar, like the site settings page.
 */
export function AiLimitsForm({ config }: { config: AiGlobalConfig }) {
  const t = useT();
  const router = useRouter();
  const { addToast } = useToast();
  const { setIsDirty, setSaveAction, setCancelAction } = useUnsavedChanges();

  const [state, setState] = useState(config);
  const [baseline, setBaseline] = useState(config);

  const isDirty = useMemo(
    () => JSON.stringify(state) !== JSON.stringify(baseline),
    [state, baseline],
  );

  useEffect(() => {
    setIsDirty(isDirty);
  }, [isDirty, setIsDirty]);

  const invalid = useMemo(
    () =>
      QUOTA_FIELDS.some((field) =>
        outOfRange(state.quota[field], AI_QUOTA_BOUNDS[field].min, AI_QUOTA_BOUNDS[field].max),
      ) ||
      CAP_FIELDS.some((field) =>
        outOfRange(state.caps[field], AI_CAP_BOUNDS[field].min, AI_CAP_BOUNDS[field].max),
      ),
    [state],
  );

  const handleSave = useCallback(async () => {
    if (invalid) {
      addToast({ message: t("adminAi.errors.invalidToast"), variant: "danger" });
      return;
    }

    const formData = new FormData();
    formData.set("config", JSON.stringify(state));

    const result = await updateAiGlobalConfig(formData);

    if (result.ok) {
      setBaseline(state);
      router.refresh();
      addToast({ message: t("adminAi.saved"), variant: "success" });
    } else {
      addToast({ message: result.error, variant: "danger" });
    }
  }, [state, invalid, router, addToast, t]);

  const handleCancel = useCallback(() => setState(baseline), [baseline]);

  useEffect(() => {
    setSaveAction(handleSave);
    setCancelAction(handleCancel);
    return () => {
      setSaveAction(null);
      setCancelAction(null);
    };
  }, [handleSave, handleCancel, setSaveAction, setCancelAction]);

  // Leaving the page must not leave the bar behind.
  useEffect(() => () => setIsDirty(false), [setIsDirty]);

  const setQuota = (field: keyof AiModelQuota, value: number) => {
    setState((prev) => ({
      ...prev,
      quota: { ...prev.quota, [field]: Number(value) || 0 },
    }));
  };

  const setCap = (field: keyof AiLimits, value: number) => {
    setState((prev) => ({
      ...prev,
      caps: { ...prev.caps, [field]: Number(value) || 0 },
    }));
  };

  return (
    <SectionGrid>
      <Section
        title={t("adminAi.quota.title")}
        description={t("adminAi.quota.description")}
        span="full"
        num={1}
        icon="navAi"
      >
        <Grid
          fillWidth
          gap="24"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
            alignItems: "start",
          }}
        >
          {QUOTA_FIELDS.map((field) => {
            const { min, max } = AI_QUOTA_BOUNDS[field];
            const bad = outOfRange(state.quota[field], min, max);
            return (
              <NumberInput
                key={field}
                id={`ai-quota-${field}`}
                label={t(`adminAi.quota.${field}`)}
                value={state.quota[field]}
                min={min}
                max={max}
                error={bad}
                errorMessage={bad ? t("adminAi.range", { min, max }) : undefined}
                onValueChange={(value: number) => setQuota(field, value)}
              />
            );
          })}
        </Grid>
        <Feedback
          tone="info"
          title={t("adminAi.quota.noteTitle")}
          description={t("adminAi.quota.note")}
        />
      </Section>

      <Section
        title={t("adminAi.caps.title")}
        description={t("adminAi.caps.description")}
        span="full"
        num={2}
        icon="navAi"
      >
        <Grid
          fillWidth
          gap="16"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
            alignItems: "start",
          }}
        >
          {CAP_FIELDS.map((field) => {
            const { min, max } = AI_CAP_BOUNDS[field];
            const bad = outOfRange(state.caps[field], min, max);
            return (
              <NumberInput
                key={field}
                id={`ai-cap-${field}`}
                label={t(`adminAi.caps.${field}`)}
                value={state.caps[field]}
                min={min}
                max={max}
                error={bad}
                errorMessage={bad ? t("adminAi.range", { min, max }) : undefined}
                onValueChange={(value: number) => setCap(field, value)}
              />
            );
          })}
        </Grid>
      </Section>
    </SectionGrid>
  );
}
