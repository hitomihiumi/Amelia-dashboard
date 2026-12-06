"use client";

import { Column, Flex, Line, Row, Tag, Text } from "@once-ui-system/core";
import React from "react";
import { DashIcon } from "@/components/dashboard/DashIcon";
import { Reveal } from "@/components/layout/Reveal";
import { IconName } from "@/resources/icons";

export interface SectionProps {
  title: string;
  description?: string;
  children?: React.ReactNode;
  /** Position on the page: the card appears this many steps after the page header. */
  num: number;
  icon?: IconName;
  switcher?: React.ReactNode;
  /** Marks a paid setting with a lock and a "Premium" tag next to the title. */
  premium?: boolean;
  /** Kept for old call sites: every card already takes the full width of the single column. */
  span?: "full";
  className?: string;
}

/**
 * One card of a settings page: icon, title and a line of explanation on top, the controls
 * below the divider. Cards are stacked in a single column and appear one after another.
 */
export const Section: React.FC<SectionProps> = ({
  title,
  description,
  children,
  num,
  icon,
  switcher,
  premium,
  span: _span,
  className,
  ...rest
}) => {
  return (
    <Reveal index={num} fillWidth style={{ minWidth: 0 }}>
      <Flex
        direction="column"
        fillWidth
        gap="16"
        padding="24"
        radius="l"
        border="neutral-medium"
        background="surface"
        className={className}
        {...rest}
      >
        <Row gap="16" style={{ minWidth: 0 }}>
          {icon && <DashIcon name={icon} />}
          {/* Wraps: a long description next to the switch drops the switch below instead of squeezing the text. */}
          <Row
            horizontal="between"
            vertical="center"
            fillWidth
            wrap
            gap="12"
            style={{ minWidth: 0 }}
          >
            <Column gap="8" style={{ flex: "1 1 220px", minWidth: 0 }}>
              <Row gap="8" vertical="center" wrap>
                <Text textVariant="body-strong-l">{title}</Text>
                {premium && <Tag tone="brand" prefixIcon="lock" label="Premium" size="s" />}
              </Row>
              {description && (
                <Text textVariant="body-default-s" onBackground="neutral-medium">
                  {description}
                </Text>
              )}
            </Column>
            {switcher && <Row style={{ flexShrink: 0 }}>{switcher}</Row>}
          </Row>
        </Row>
        {children && (
          <>
            <Line />
            {children}
          </>
        )}
      </Flex>
    </Reveal>
  );
};
