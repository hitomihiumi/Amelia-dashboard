"use client";

import React, { ReactNode } from "react";
import { Icon, type TShirtSizes } from "@once-ui-system/core";
import { IconName } from "@/resources/icons";

export interface DashIconProps {
  name: IconName;
  size?: TShirtSizes;
  decorative?: boolean;
  tooltip?: ReactNode;
  tooltipPosition?: "top" | "bottom" | "left" | "right";
  className?: string;
  style?: React.CSSProperties;
}

/** The tinted brand square that leads a settings section. */
export const DashIcon = ({
  name,
  size = "m",
  decorative = false,
  tooltip,
  tooltipPosition = "top",
  className,
  style,
}: DashIconProps) => (
  <Icon
    name={name}
    size={size}
    box="outline"
    tone="brand"
    decorative={decorative}
    tooltip={tooltip}
    tooltipPosition={tooltipPosition}
    className={className}
    style={style}
  />
);
