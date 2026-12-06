import { ReactNode } from "react";
import { Reveal } from "@/components/layout/Reveal";
import { notFound } from "next/navigation";
import { Avatar, Column, Row, Text } from "@once-ui-system/core";
import { fetchGuildBrief } from "@/lib/discord/rest";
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

  if (!/^\d{17,20}$/.test(guildId)) notFound();

  // Resolved with the bot token: a banned user is not a member any more and
  // could not see the server through their own Discord session.
  const guild = await fetchGuildBrief(guildId);
  if (!guild) notFound();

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
