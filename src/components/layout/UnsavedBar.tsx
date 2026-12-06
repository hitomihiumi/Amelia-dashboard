"use client";

import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";
import { Column, Flex, Text, Button, Row } from "@once-ui-system/core";
import { useEffect, useState } from "react";

import styles from "./UnsavedBar.module.scss";
import classNames from "classnames";
import { useT } from "@/i18n/client";

export function UnsavedBar() {
  const t = useT();
  const { isDirty, isSaving, runSave, runCancel, blockedNavigationSignal } = useUnsavedChanges();
  const [attention, setAttention] = useState(false);
  const [isRendered, setIsRendered] = useState(isDirty);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (blockedNavigationSignal === 0) return;
    setAttention(true);
    const t = window.setTimeout(() => setAttention(false), 900);
    return () => window.clearTimeout(t);
  }, [blockedNavigationSignal]);

  useEffect(() => {
    if (isDirty) {
      setIsRendered(true);
      setIsClosing(false);
      return;
    }

    if (!isRendered) return;

    setIsClosing(true);
    const t = window.setTimeout(() => {
      setIsRendered(false);
      setIsClosing(false);
    }, 200);

    return () => window.clearTimeout(t);
  }, [isDirty, isRendered]);

  if (!isRendered) {
    return null;
  }

  return (
    <Row
      position="fixed"
      bottom="0"
      left="0"
      fillWidth
      padding="24"
      paddingBottom={"xl"}
      horizontal="center"
      zIndex={"9"}
      className={classNames(styles.barAnimation, styles[isClosing ? "animation-bottom-out" : "animation-bottom"])}
    >
      <Flex
        background="surface"
        border="neutral-strong"
        radius="l"
        padding="8"
        vertical="center"
        horizontal="between"
        gap={"8"}
        maxWidth={"s"}
        style={{
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.12)",
        }}
        s={{
          direction: "column",
        }}
      >
        <Column paddingX={"s"}><Text textVariant="body-strong-m" >
          {t("common.unsaved.message")}
        </Text></Column>

        <Row gap="16" className={styles.buttonRow}>
          <Button variant="secondary" onClick={runCancel} disabled={isSaving} fillWidth>
            {t("common.actions.cancel")}
          </Button>
          <Button variant="primary" onClick={runSave} disabled={isSaving} fillWidth>
            {isSaving ? t("common.actions.saving") : t("common.actions.saveChanges")}
          </Button>
        </Row>
      </Flex>
    </Row>
  );
}
