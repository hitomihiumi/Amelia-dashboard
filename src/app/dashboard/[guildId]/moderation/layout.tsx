import type { ReactNode } from "react";
import { ModerationTabs } from "@/components/dashboard/ModerationTabs";
import { Reveal } from "@/components/layout/Reveal";
import { Column } from "@once-ui-system/core";

export default async function ModerationLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ guildId: string }>;
}) {
  const { guildId } = await params;
  return (
    <Column fillWidth gap="24">
      <Reveal index={0} fillWidth>
        <ModerationTabs guildId={guildId} />
      </Reveal>
      {children}
    </Column>
  );
}
