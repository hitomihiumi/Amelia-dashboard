import {
  Text,
  Column,
  Line,
  List,
  ListItem,
  Row,
} from "@once-ui-system/core";
import { RevealFx } from "@once-ui-system/fx";
import type { Metadata } from "next";
import { getFormatters, getT } from "@/i18n/server";
import { pageMetadata } from "@/lib/seo/metadata";
import { CookieSettingsButton } from "@/components/consent/CookieSettingsButton";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();

  return pageMetadata({
    title: t("common.nav.privacy"),
    description: t("site.legal.privacy.metaDescription"),
    path: "/privacy",
  });
}

export default async function PrivacyPolicyPage() {
  const t = await getT();
  const format = await getFormatters();

  return (
    <Row fill center paddingX="l" paddingBottom="l">
      <Column maxWidth="m" gap="24">
        <RevealFx translateY={-0.5}>
          <Column gap="8">
            <Text as="h1" textVariant="heading-strong-xl">{t("common.nav.privacy")}</Text>
            <Text textVariant="body-default-m" onBackground="neutral-weak">
              {t("site.legal.lastUpdated", {
                date: format.date("2026-12-04", { dateStyle: "long", timeZone: "UTC" }),
              })}
            </Text>
          </Column>
        </RevealFx>

        <RevealFx delay={100} translateY={-0.5}>
          <Line />
        </RevealFx>

        <RevealFx delay={400} translateY={-0.5}>
          <Column gap="16">
            <Text textVariant="heading-strong-m">{t("site.legal.privacy.s1.title")}</Text>
            <Text textVariant="body-default-m" onBackground="neutral-medium">
              {t("site.legal.privacy.s1.intro")}
            </Text>
            <List as={"ul"} textVariant="body-default-m" gap="4">
              <ListItem>
                <strong>{t("site.legal.privacy.s1.items.user.label")}</strong>{" "}
                {t("site.legal.privacy.s1.items.user.text")}
              </ListItem>
              <ListItem>
                <strong>{t("site.legal.privacy.s1.items.guild.label")}</strong>{" "}
                {t("site.legal.privacy.s1.items.guild.text")}
              </ListItem>
              <ListItem>
                <strong>{t("site.legal.privacy.s1.items.activity.label")}</strong>{" "}
                {t("site.legal.privacy.s1.items.activity.text")}
              </ListItem>
              <ListItem>
                <strong>{t("site.legal.privacy.s1.items.content.label")}</strong>{" "}
                {t("site.legal.privacy.s1.items.content.text")}
              </ListItem>
            </List>
          </Column>
        </RevealFx>

        <RevealFx delay={700} translateY={-0.5}>
          <Column gap="16">
            <Text textVariant="heading-strong-m">{t("site.legal.privacy.s2.title")}</Text>
            <Text textVariant="body-default-m" onBackground="neutral-medium">
              {t("site.legal.privacy.s2.intro")}
            </Text>
            <List as={"ul"} textVariant="body-default-m" gap="4">
              <ListItem>{t("site.legal.privacy.s2.items.i1")}</ListItem>
              <ListItem>{t("site.legal.privacy.s2.items.i2")}</ListItem>
              <ListItem>{t("site.legal.privacy.s2.items.i3")}</ListItem>
              <ListItem>{t("site.legal.privacy.s2.items.i4")}</ListItem>
            </List>
          </Column>
        </RevealFx>

        <RevealFx delay={1000} translateY={-0.5}>
          <Column gap="16">
            <Text textVariant="heading-strong-m">{t("site.legal.privacy.s3.title")}</Text>
            <Text textVariant="body-default-m" onBackground="neutral-medium">
              {t("site.legal.privacy.s3.before")}{" "}
              <strong>{t("site.legal.privacy.s3.emphasis")}</strong>{" "}
              {t("site.legal.privacy.s3.after")}
            </Text>
          </Column>
        </RevealFx>

        <RevealFx delay={1300} translateY={-0.5}>
          <Column gap="16">
            <Text textVariant="heading-strong-m">{t("site.legal.privacy.s4.title")}</Text>
            <Text textVariant="body-default-m" onBackground="neutral-medium">
              {t("site.legal.privacy.s4.text")}
            </Text>
          </Column>
        </RevealFx>

        <RevealFx delay={1450} translateY={-0.5}>
          <Column gap="16" id="self-bots" style={{ scrollMarginTop: "6rem" }}>
            <Text textVariant="heading-strong-m">{t("site.legal.privacy.antiScraper.title")}</Text>
            <Text textVariant="body-default-m" onBackground="neutral-medium">
              {t("site.legal.privacy.antiScraper.intro")}
            </Text>
            <List as={"ul"} textVariant="body-default-m" gap="4">
              {(["stored", "activity", "traps", "decisions", "rights"] as const).map((item) => (
                <ListItem key={item}>
                  <strong>{t(`site.legal.privacy.antiScraper.items.${item}.label`)}</strong>{" "}
                  {t(`site.legal.privacy.antiScraper.items.${item}.text`)}
                </ListItem>
              ))}
            </List>
          </Column>
        </RevealFx>

        <RevealFx delay={1600} translateY={-0.5}>
          <Column gap="16" id="cookies" style={{ scrollMarginTop: "6rem" }}>
            <Text textVariant="heading-strong-m">{t("site.legal.privacy.cookies.title")}</Text>
            <Text textVariant="body-default-m" onBackground="neutral-medium">
              {t("site.legal.privacy.cookies.intro")}
            </Text>
            <List as={"ul"} textVariant="body-default-m" gap="4">
              <ListItem>
                <strong>{t("site.legal.privacy.cookies.items.session.label")}</strong>{" "}
                {t("site.legal.privacy.cookies.items.session.text")}
              </ListItem>
              <ListItem>
                <strong>{t("site.legal.privacy.cookies.items.language.label")}</strong>{" "}
                {t("site.legal.privacy.cookies.items.language.text")}
              </ListItem>
              <ListItem>
                <strong>{t("site.legal.privacy.cookies.items.consent.label")}</strong>{" "}
                {t("site.legal.privacy.cookies.items.consent.text")}
              </ListItem>
              <ListItem>
                <strong>{t("site.legal.privacy.cookies.items.analytics.label")}</strong>{" "}
                {t("site.legal.privacy.cookies.items.analytics.text")}
              </ListItem>
              <ListItem>
                <strong>{t("site.legal.privacy.cookies.items.drafts.label")}</strong>{" "}
                {t("site.legal.privacy.cookies.items.drafts.text")}
              </ListItem>
            </List>
            <CookieSettingsButton style={{ alignSelf: "flex-start" }} />
          </Column>
        </RevealFx>

        <RevealFx delay={1900} translateY={-0.5}>
          <Column gap="16">
            <Text textVariant="heading-strong-m">{t("site.legal.privacy.s5.title")}</Text>
            <Text textVariant="body-default-m" onBackground="neutral-medium">
              {t("site.legal.privacy.s5.text")}
            </Text>
          </Column>
        </RevealFx>
      </Column>
    </Row>
  );
}
