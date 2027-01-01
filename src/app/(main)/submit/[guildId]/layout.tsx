import { ReactNode } from "react";
import { Reveal } from "@/components/layout/Reveal";
import { Avatar, Column, Row, Text } from "@once-ui-system/core";
import { requireSubmitGuild } from "@/lib/moderation/submitGuild";
import { getT } from "@/i18n/server";
import { PRIVATE_METADATA } from "@/lib/seo/metadata";
import type { Metadata } from "next";

// Only meant for signed in people: kept out of search results.
export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Submit – Amelia" };

export default async function SubmitLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ guildId: string }>;
}) {
  const t = await getT();
  const { guildId } = await params;

  const guild = await requireSubmitGuild(guildId);

  return (
    <Row fillWidth horizontal="center" paddingY="32" paddingX="16">
      <Column maxWidth="s" gap="24">
        <Row gap="12" vertical="center">
          <Avatar src={guild.iconUrl || undefined} size="l" />
          <Column gap="2" style={{ minWidth: 0 }}>
            <Text textVariant="heading-strong-m">{guild.name}</Text>
            <Text textVariant="body-default-s" onBackground="neutral-weak">
              {t("site.submit.layout.subtitle")}
            </Text>
          </Column>
        </Row>

        <Reveal index={1} fillWidth>
          {children}
        </Reveal>
      </Column>
    </Row>
  );
}
