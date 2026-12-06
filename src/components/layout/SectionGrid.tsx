import { Column } from "@once-ui-system/core";
import type { ReactNode } from "react";

/**
 * The stack of settings cards on a page: always one column, so the eye only travels down.
 * `gap` is the space between cards.
 */
export function SectionGrid({
  children,
  gap = "16",
}: {
  children: ReactNode;
  gap?: "12" | "16" | "24";
}) {
  return (
    <Column fillWidth gap={gap} minWidth={0}>
      {children}
    </Column>
  );
}

/** Kept for call sites that used to ask for a full-width cell; in one column every card is full width. */
function Full({ children }: { children: ReactNode }) {
  return (
    <Column fillWidth minWidth={0}>
      {children}
    </Column>
  );
}

SectionGrid.Full = Full;
