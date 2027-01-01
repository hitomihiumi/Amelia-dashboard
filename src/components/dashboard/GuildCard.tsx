"use client";

import { Button, Column, Line, Row, Tag, Text, Animation, Skeleton } from "@once-ui-system/core";
import { useT } from "@/i18n/client";
import { AvatarWFrame } from "@/components/user/AvatarWFrame";

import styles from "./GuildCard.module.scss";

interface GuildCardProps {
  name: string;
  id: string;
  hasBot: boolean;
  icon: string | null;
  inviteURL: string | null;
}

export const GuildCard: React.FC<GuildCardProps> = ({ name, id, icon, hasBot, inviteURL }) => {
  const t = useT();
  return (
    <Column
      padding={"24"}
      background={"surface"}
      radius={"l"}
      gap={"16"}
      fillWidth
      style={{
        maxWidth: "30rem",
      }}
      border={"neutral-strong"}
      className={styles.card}
    >
      <Row gap={"12"}>
        <AvatarWFrame src={icon || undefined} size={"xl"} radius={"full"} />
        <Column vertical={"between"}>
          <Text textVariant={"heading-strong-xs"}>{name}</Text>
          <Tag size={"s"} tone={hasBot ? "brand" : "neutral"}>
            {hasBot ? t("settings.guilds.botPresent") : t("settings.guilds.botMissing")}
          </Tag>
        </Column>
      </Row>
      <Line />
      {hasBot ? (
        // Not prefetched: every server would have its access checked with Discord as soon as the
        // list is shown, which runs into the rate limit of Discord.
        <Button fillWidth prefixIcon={"gear"} href={`/dashboard/${id}`} {...{ prefetch: false }}>
          {t("settings.guilds.manage")}
        </Button>
      ) : (
        <Button
          fillWidth
          prefixIcon={"plus"}
          variant={"secondary"}
          target={"_blank"}
          href={inviteURL || ""}
        >
          {t("settings.guilds.invite")}
        </Button>
      )}
    </Column>
  );
};

export const SkeletonGuildCard = ({}) => {
  return (
    <Column
      padding={"24"}
      background={"surface"}
      radius={"l"}
      gap={"16"}
      fillWidth
      style={{
        maxWidth: "30rem",
      }}
      border={"neutral-strong"}
    >
      <Row gap={"12"}>
        <Skeleton
          shape="circle"
          size="l"
          style={{
            minWidth: "var(--static-space-56)",
            minHeight: "var(--static-space-56)",
            maxWidth: "var(--static-space-56)",
            maxHeight: "var(--static-space-56)",
          }}
        />
        <Column vertical={"between"} fillWidth>
          <Skeleton shape="line" size="s" width="50%" />
          <Skeleton shape="line" size="s" width="25%" delay={100} />
        </Column>
      </Row>
      <Line />
      <Skeleton shape="line" size="l" fillWidth delay={200} />
    </Column>
  );
};
