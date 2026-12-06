"use client";

import { Dropdown, type DropdownProps } from "@once-ui-system/core";
import type { ReactNode, Ref } from "react";

export interface PopoverProps extends Omit<DropdownProps, "children"> {
  /** What floats next to the trigger: options, a picker, a small form. */
  dropdown?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A trigger with a floating panel. Once UI 3 takes the panel as `children`; most of the
 * dashboard reads better with the trigger and the panel named side by side, so this keeps
 * that shape on top of `Dropdown`.
 */
export function Popover({ dropdown, ...rest }: PopoverProps) {
  return <Dropdown {...(rest as DropdownProps)}>{dropdown}</Dropdown>;
}
