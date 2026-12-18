"use client";

import { useToast } from "@once-ui-system/core";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";
import { useT } from "@/i18n/client";
import type { GuildActionState } from "@/types/dashboard";

/**
 * The state every settings page of a server shares: the values being edited, what was saved last,
 * and the hooks into the save bar at the bottom (save, cancel, "unsaved changes").
 * `save` gets the JSON of the values; it is the server action of the page.
 */
export function useSettingsForm<T extends object>(
  defaults: T,
  save: (formData: FormData) => Promise<GuildActionState>,
) {
  const t = useT();
  const router = useRouter();
  const { addToast } = useToast();
  const { setIsDirty, setSaveAction, setCancelAction } = useUnsavedChanges();

  const [settings, setSettings] = useState<T>(defaults);
  const [baseline, setBaseline] = useState<T>(defaults);

  const isDirty = JSON.stringify(settings) !== JSON.stringify(baseline);
  useEffect(() => setIsDirty(isDirty), [isDirty, setIsDirty]);
  useEffect(() => () => setIsDirty(false), [setIsDirty]);

  const handleSave = useCallback(async () => {
    const fd = new FormData();
    fd.set("settings", JSON.stringify(settings));
    const result = await save(fd);

    if (!result) {
      addToast({ variant: "danger", message: t("settings.shared.noResponse") });
      return;
    }
    if (result.ok) {
      setBaseline(settings);
      addToast({ variant: "success", message: t("settings.shared.saveSuccess") });
      router.refresh();
      return;
    }
    addToast({ variant: "danger", message: result.error ?? t("settings.shared.saveFailed") });
  }, [settings, save, addToast, router, t]);

  const handleCancel = useCallback(() => setSettings(baseline), [baseline]);

  useEffect(() => {
    setSaveAction(handleSave);
    setCancelAction(handleCancel);
    return () => {
      setSaveAction(null);
      setCancelAction(null);
    };
  }, [handleSave, handleCancel, setSaveAction, setCancelAction]);

  const update = useCallback(
    (patch: Partial<T>) => setSettings((prev) => ({ ...prev, ...patch })),
    [],
  );

  return { settings, update };
}
