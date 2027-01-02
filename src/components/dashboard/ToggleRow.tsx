"use client";

import { Setting, Switch } from "@once-ui-system/core";
import type { ReactNode } from "react";

/**
 * A settings row: the name and a line of explanation on the left, the switch on the right.
 * One row per setting keeps the label next to what it controls, however wide the card is.
 */
export function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  label: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onCheckedChange: () => void;
  disabled?: boolean;
}) {
  return (
    <Setting fillWidth wrap={false} label={label} description={description}>
      <Switch checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} />
    </Setting>
  );
}
