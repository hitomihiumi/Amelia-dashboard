import React from "react";
import { Button, Column, Line, Row, Text } from "@once-ui-system/core";
import { Reveal } from "@/components/layout/Reveal";
import { CONFIG_DEFAULTS, getGlobalConfig } from "@/lib/admin/config";
import { getStatusSnapshot } from "@/lib/status/status";
import { getPublishedPosts } from "@/lib/news/news";
import { Hero } from "@/components/main/landing/Hero";
import { LandingStats } from "@/components/main/landing/LandingStats";
import { Features } from "@/components/main/landing/Features";
import { LatestNews } from "@/components/main/landing/LatestNews";
import { StatusTeaser } from "@/components/main/landing/StatusTeaser";
import { JsonLd } from "@/components/seo/JsonLd";
import { baseURL, meta, schema } from "@/resources";
import { getT } from "@/i18n/server";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

// Title, description and social card come from the root layout; the page only claims its URL.
export const metadata: Metadata = { alternates: { canonical: "/" } };

const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${baseURL}/#website`,
    url: baseURL,
    name: schema.name,
    description: meta.home.description,
    inLanguage: ["en", "ru", "uk"],
  },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${baseURL}/#bot`,
    name: schema.name,
    url: baseURL,
    description: meta.home.description,
    image: `${baseURL}${schema.logo}`,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Discord",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    author: { "@type": "Person", name: schema.author.name, url: schema.author.url },
    sameAs: schema.sameAs,
  },
];

export default async function Home() {
  const t = await getT();
  const [config, snapshot, news] = await Promise.all([
    getGlobalConfig(),
    getStatusSnapshot(),
    getPublishedPosts({ take: 3 }),
  ]);

  const inviteUrl = config.inviteUrl || CONFIG_DEFAULTS.inviteUrl;

  // Texts an admin has customised are shown as written; the untouched defaults are translated.
  const customTagline =
    config.heroTagline && config.heroTagline !== CONFIG_DEFAULTS.heroTagline
      ? config.heroTagline
      : null;
  const customText =
    config.heroText && config.heroText !== CONFIG_DEFAULTS.heroText ? config.heroText : null;

  return (
    <Row fill horizontal="center" paddingY="32" paddingX="16">
      <JsonLd data={STRUCTURED_DATA} />
      <Column maxWidth="l" fill gap="xl">
        <Reveal index={0}>
          <Row fill center>
            <Row fillWidth fitHeight>
              <Hero
                tagline={customTagline ?? t("site.landing.hero.tagline")}
                text={customText ?? t("site.landing.hero.text")}
                inviteUrl={inviteUrl}
              />
            </Row>
          </Row>
        </Reveal>

        <Reveal index={1}>
          <Line vert={false} />
        </Reveal>

        <Reveal index={2}>
          <Column fill gap="16">
            <Column gap="4" horizontal="center">
              <Text textVariant="label-default-s" onBackground="brand-medium">
                {t("site.landing.stats.eyebrow")}
              </Text>
              <Text as="h2" textVariant="heading-strong-l" align="center">
                {t("site.landing.stats.title")}
              </Text>
            </Column>
            <LandingStats initialSnapshot={snapshot} />
            <StatusTeaser status={snapshot.overall} />
          </Column>
        </Reveal>

        <Reveal index={3}>
          <Line vert={false} />
        </Reveal>

        <Reveal index={4}>
          <Features />
        </Reveal>

        <Reveal index={5}>
          <Line vert={false} />
        </Reveal>

        <Reveal index={6}>
          <LatestNews posts={news.posts} />
        </Reveal>
      </Column>
    </Row>
  );
}
