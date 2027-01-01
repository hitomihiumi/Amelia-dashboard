import { Column, Spinner } from "@once-ui-system/core";

/** Opening a server from the list: its layout still checks the access with Discord. */
export default function Loading() {
  return (
    <Column fillWidth center minHeight="100vh">
      <Spinner size="l" />
    </Column>
  );
}
