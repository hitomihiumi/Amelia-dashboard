import React, { type ComponentProps } from "react";
import { Column, Row } from "@once-ui-system/core";

/**
 * A list without bullets or indent: a `ul` made of the layout primitives. Flex rows are not
 * `list-item`s, so no marker is drawn; the element keeps the list semantics.
 */
export function PlainList({
  children,
  ...rest
}: Omit<ComponentProps<typeof Column>, "ref">) {
  return (
    <Column as="ul" fillWidth margin="0" padding="0" {...(rest as object)}>
      {children}
    </Column>
  );
}

export function PlainItem({ children, ...rest }: Omit<ComponentProps<typeof Row>, "ref">) {
  return (
    <Row as="li" {...(rest as object)}>
      {children}
    </Row>
  );
}
