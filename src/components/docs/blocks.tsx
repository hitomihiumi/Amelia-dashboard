import { Column, Icon, Row, Text } from "@once-ui-system/core";
import type { ReactNode } from "react";

/**
 * "In short" box at the top of a page: what the module does and the one thing to do first.
 * The content is a plain Markdown list.
 */
export function Tldr({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Column
      fillWidth
      gap="8"
      padding="20"
      radius="l"
      border="brand-medium"
      background="brand-alpha-weak"
      marginTop="16"
      marginBottom="16"
    >
      <Row gap="8" vertical="center">
        <Icon name="rocket" size="s" onBackground="brand-medium" />
        <Text textVariant="label-strong-m" onBackground="brand-strong">
          {title}
        </Text>
      </Row>
      <Column fillWidth gap="4">
        {children}
      </Column>
    </Column>
  );
}

/** Numbered steps with a rail on the left. Put `<Step title="…">` blocks inside. */
export function Steps({ children }: { children: ReactNode }) {
  return (
    <Column
      fillWidth
      gap="0"
      marginTop="16"
      marginBottom="16"
      style={{ counterReset: "docs-step" }}
    >
      {children}
    </Column>
  );
}

export function Step({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Row fillWidth gap="16" style={{ counterIncrement: "docs-step" }}>
      <Column horizontal="center" gap="4" style={{ flexShrink: 0 }}>
        <Row
          center
          radius="full"
          background="neutral-alpha-medium"
          border="neutral-medium"
          style={{ width: "2rem", height: "2rem" }}
        >
          <Text textVariant="label-strong-s" className="docs-step-number" />
        </Row>
        <Column flex={1} style={{ width: 1, background: "var(--neutral-alpha-medium)" }} />
      </Column>
      <Column fillWidth gap="4" paddingBottom="16" minWidth={0}>
        <Text textVariant="heading-strong-s">{title}</Text>
        {children}
      </Column>
    </Row>
  );
}
