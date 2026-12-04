import React from "react";
import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import {
  Button,
  Column,
  Feedback,
  Flex,
  Input,
  Line,
  Row,
  RevealFx,
  Text,
} from "@once-ui-system/core";
import { authOptions } from "@/lib/auth";
import { getT } from "@/i18n/server";
import { pageMetadata } from "@/lib/seo/metadata";
import {
  type PublicAccount,
  lookupAccount,
  parseUserId,
  searchConfirmed,
} from "@/lib/antiScraper/public";
import { allowLookup } from "@/lib/antiScraper/rateLimit";
import { LookupResult } from "@/components/scrapers/LookupResult";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return pageMetadata({
    title: t("scrapers.lookup.title"),
    description: t("scrapers.lookup.metaDescription"),
    path: "/scrapers",
  });
}

type Outcome =
  | { kind: "idle" }
  | { kind: "results"; accounts: PublicAccount[] }
  | { kind: "error"; message: "invalid" | "rateLimited" | "unavailable" | "noResults" };

export default async function ScraperLookupPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const t = await getT();
  const session = await getServerSession(authOptions);
  const signedIn = Boolean(session?.user?.id);

  const raw = (await searchParams).q;
  const query = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 100) ?? "";

  let outcome: Outcome = { kind: "idle" };
  if (query) {
    const id = parseUserId(query);
    if (!id && !signedIn) {
      outcome = { kind: "error", message: "invalid" };
    } else if (!(await allowLookup(session?.user?.id ?? null))) {
      outcome = { kind: "error", message: "rateLimited" };
    } else {
      try {
        const accounts = id ? [await lookupAccount(id, signedIn)] : await searchConfirmed(query);
        outcome = accounts.length
          ? { kind: "results", accounts }
          : { kind: "error", message: "noResults" };
      } catch (error) {
        console.error("[Scraper lookup]:", error);
        outcome = { kind: "error", message: "unavailable" };
      }
    }
  }

  return (
    <Flex fill center paddingX="l" paddingBottom="l" paddingTop="40">
      <Column maxWidth="s" gap="24" fillWidth>
        <RevealFx translateY={-0.5}>
          <Column gap="8">
            <Text as="h1" variant="heading-strong-xl">
              {t("scrapers.lookup.title")}
            </Text>
            <Text variant="body-default-m" onBackground="neutral-weak">
              {t("scrapers.lookup.intro")}
            </Text>
          </Column>
        </RevealFx>

        <form method="get" action="/scrapers">
          <Column gap="8">
            <Row gap="8" vertical="center">
              <Input
                id="scraper-query"
                name="q"
                defaultValue={query}
                label={t(signedIn ? "scrapers.lookup.labelSignedIn" : "scrapers.lookup.label")}
                autoComplete="off"
                maxLength={100}
              />
              <Button type="submit" size="l">
                {t("scrapers.lookup.submit")}
              </Button>
            </Row>
            <Text variant="body-default-xs" onBackground="neutral-weak">
              {t(signedIn ? "scrapers.lookup.hintSignedIn" : "scrapers.lookup.hintAnonymous")}
            </Text>
          </Column>
        </form>

        {outcome.kind === "error" && (
          <Feedback
            variant={outcome.message === "noResults" ? "info" : "danger"}
            description={t(`scrapers.lookup.${outcome.message}`)}
          />
        )}
        {outcome.kind === "results" &&
          outcome.accounts.map((account) => (
            <LookupResult key={account.userId} account={account} />
          ))}

        <Line />
        <Column gap="8">
          <Text variant="heading-strong-s">{t("scrapers.lookup.howItWorks")}</Text>
          <Text variant="body-default-s" onBackground="neutral-weak">
            {t("scrapers.lookup.howItWorksText")}
          </Text>
        </Column>
      </Column>
    </Flex>
  );
}
