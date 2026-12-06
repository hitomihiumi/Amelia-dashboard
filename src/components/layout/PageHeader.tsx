import { Column, Flex, Row, Text } from "@once-ui-system/core";
import { Reveal } from "@/components/layout/Reveal";
import type { ReactNode } from "react";

/**
 * Title block of a settings page. `actions` sit on the right of the title next to wide
 * screens and drop below it on narrow ones.
 */
export function PageHeader({
  title,
  description,
  actions,
  badge,
  eyebrow,
}: {
  /** Short caption above the title: the group of the page in the sidebar. */
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  /** Small chip next to the title (counts, status). */
  badge?: ReactNode;
}) {
  return (
    <Reveal index={0} fillWidth>
      <Flex
        fillWidth
        horizontal="between"
        vertical="end"
        gap="24"
        s={{ direction: "column", horizontal: "stretch", gap: "16" }}
      >
        <Column gap="8" minWidth={0}>
          {eyebrow && (
            <Text
              textVariant="label-strong-xs"
              onBackground="brand-medium"
              style={{ textTransform: "uppercase", letterSpacing: "0.08em" }}
            >
              {eyebrow}
            </Text>
          )}
          <Row gap="12" vertical="center" wrap>
            <Text textVariant="heading-strong-l">{title}</Text>
            {badge}
          </Row>
          {description && (
            <Text
              textVariant="body-default-m"
              onBackground="neutral-medium"
              style={{ maxWidth: "72ch" }}
            >
              {description}
            </Text>
          )}
        </Column>
        {actions && (
          <Row wrap vertical="center" gap="8" style={{ flexShrink: 0 }}>
            {actions}
          </Row>
        )}
      </Flex>
    </Reveal>
  );
}
