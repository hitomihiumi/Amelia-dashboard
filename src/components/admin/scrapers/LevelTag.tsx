import React from "react";
import { Tag } from "@once-ui-system/core";
import type { ScraperLevel } from "@/lib/db/types/AntiScraper";

const SCHEME: Record<ScraperLevel, "neutral" | "warning" | "danger" | "info" | "success"> = {
  clear: "success",
  watch: "warning",
  high: "danger",
  confirmed: "danger",
  cleared: "info",
};

/** The level of an account, coloured like the alert the bot posts. */
export function LevelTag({ level, label }: { level: ScraperLevel; label: string }) {
  return (
    <Tag scheme={SCHEME[level]} size="s">
      {label}
    </Tag>
  );
}
