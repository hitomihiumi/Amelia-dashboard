"use client";

import { Avatar, Column, Row, Tag, Text } from "@once-ui-system/core";
import { Reveal } from "@/components/layout/Reveal";
import { useT } from "@/i18n/client";

function Command({ name, command }: { name: string; command: string }) {
  return (
    <Row gap="12" vertical="start">
      <Avatar size="s" empty />
      <Column gap="4" minWidth={0}>
        <Text textVariant="label-strong-s">{name}</Text>
        <Text textVariant="code-default-s" onBackground="brand-medium">
          {command}
        </Text>
      </Column>
    </Row>
  );
}

function BotReply({
  title,
  text,
  progress,
  badge,
}: {
  title: string;
  text: string;
  progress?: number;
  badge: string;
}) {
  return (
    <Row fillWidth gap="12" vertical="start">
      <Avatar size="s" src="/images/avatar.jpg" />
      <Column gap="8" minWidth={0} fillWidth>
        <Row gap="8" vertical="center">
          <Text textVariant="label-strong-s">Amelia</Text>
          <Tag size="s" tone="brand" label={badge} />
        </Row>
        <Column
          fillWidth
          gap="4"
          paddingX="12"
          paddingY="8"
          radius="s"
          background="neutral-alpha-weak"
          style={{ borderLeft: "3px solid var(--brand-solid-strong)" }}
        >
          <Text textVariant="label-strong-s">{title}</Text>
          <Text textVariant="body-default-xs" onBackground="neutral-medium">
            {text}
          </Text>
          {progress !== undefined && (
            <Row
              fillWidth
              radius="full"
              background="neutral-alpha-medium"
              overflow="hidden"
              style={{ height: 6 }}
            >
              <Row
                solid="brand-strong"
                radius="full"
                style={{ width: `${Math.round(progress * 100)}%`, height: 6 }}
              />
            </Row>
          )}
        </Column>
      </Column>
    </Row>
  );
}

/** A small chat window on the landing page: two commands and the bot's answers. */
export function DemoChat() {
  const t = useT();

  return (
    <Column
      width="22rem"
      minWidth={0}
      radius="l"
      border="neutral-medium"
      background="surface"
      overflow="hidden"
      s={{ hide: true }}
      style={{ flexShrink: 0, textAlign: "left" }}
      aria-hidden="true"
    >
      <Row paddingX="16" paddingY="12" gap="8" vertical="center" borderBottom="neutral-medium">
        <Text textVariant="label-strong-m" onBackground="neutral-weak">
          #
        </Text>
        <Text textVariant="label-strong-m">{t("site.landing.hero.demo.channel")}</Text>
      </Row>
      <Column padding="16" gap="16">
        <Reveal index={2}>
          <Command name={t("site.landing.hero.demo.dailyUser")} command="/daily" />
        </Reveal>
        <Reveal index={4}>
          <BotReply
            badge={t("site.landing.hero.demo.bot")}
            title={t("site.landing.hero.demo.dailyTitle")}
            text={t("site.landing.hero.demo.dailyText")}
          />
        </Reveal>
        <Reveal index={6}>
          <Command name={t("site.landing.hero.demo.rankUser")} command="/rank" />
        </Reveal>
        <Reveal index={8}>
          <BotReply
            badge={t("site.landing.hero.demo.bot")}
            title={t("site.landing.hero.demo.rankTitle")}
            text={t("site.landing.hero.demo.rankText")}
            progress={1240 / 1485}
          />
        </Reveal>
      </Column>
    </Column>
  );
}
