import React from "react";
import { Row, Text } from "@once-ui-system/core";
import type { ScraperLevel } from "@/lib/db/types/AntiScraper";
import styles from "./Standing.module.scss";

const STEPS: Exclude<ScraperLevel, "cleared">[] = ["clear", "watch", "high", "confirmed"];

/** The four levels in a row, the account's level lit, like Discord's account standing. */
export function StandingScale({
  level,
  labels,
  ariaLabel,
}: {
  level: ScraperLevel;
  labels: Record<string, string>;
  ariaLabel: string;
}) {
  const current = level === "cleared" ? "clear" : level;
  const index = STEPS.indexOf(current);

  return (
    <div className={styles.scale} role="img" aria-label={`${ariaLabel}: ${labels[level]}`}>
      {STEPS.map((step, i) => (
        <div
          key={step}
          className={`${styles.step} ${styles[step]} ${i <= index ? styles.reached : ""} ${
            i === index ? styles.current : ""
          }`}
        >
          <span className={styles.bar} />
          <Row horizontal="center">
            <Text
              textVariant={i === index ? "label-strong-s" : "label-default-s"}
              onBackground={i === index ? "neutral-strong" : "neutral-weak"}
            >
              {labels[step]}
            </Text>
          </Row>
        </div>
      ))}
    </div>
  );
}
