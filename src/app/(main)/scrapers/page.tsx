import React from "react";
import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import {
  Button,
  Column,
  Feedback,
  Icon,
  Input,
  Row,
  Tag,
  Text,
} from "@once-ui-system/core";
import { RevealFx } from "@once-ui-system/fx";
import { authOptions } from "@/lib/auth";
import { getT } from "@/i18n/server";
import { PRIVATE_METADATA } from "@/lib/seo/metadata";
import {
  type PublicAccount,
  type PublicStatus,
  lookupAccount,
  parseUserId,
  searchConfirmed,
} from "@/lib/antiScraper/public";
import { allowLookup } from "@/lib/antiScraper/rateLimit";
import { LookupResult, STATUS_SCHEME } from "@/components/scrapers/LookupResult";
import { SignInPrompt } from "@/components/moderation/SignInPrompt";
import styles from "@/components/scrapers/Lookup.module.scss";

export const dynamic = "force-dynamic";

// Only for signed in people: kept out of search results.
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { ...PRIVATE_METADATA, title: `${t("scrapers.lookup.title")} – Amelia` };
}

type Outcome =
  | { kind: "idle" }
  | { kind: "results"; accounts: PublicAccount[] }
  | { kind: "error"; message: "invalid" | "rateLimited" | "unavailable" | "noResults" };

const STATUSES: PublicStatus[] = ["none", "suspected", "confirmed"];

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <Column
      fillWidth
      gap="16"
      padding="24"
      radius="l"
      border="neutral-alpha-medium"
      background="surface"
      className={className}
    >
      {children}
    </Column>
  );
}

export default async function ScraperLookupPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const t = await getT();
  const session = await getServerSession(authOptions);
  const viewerId = session?.user?.id ?? null;

  const raw = (await searchParams).q;
  const query = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 100) ?? "";

  let outcome: Outcome = { kind: "idle" };
  if (viewerId && query) {
    const id = parseUserId(query);
    if (!id && query.length < 2) {
      outcome = { kind: "error", message: "invalid" };
    } else if (!(await allowLookup(viewerId))) {
      outcome = { kind: "error", message: "rateLimited" };
    } else {
      try {
        const accounts = id ? [await lookupAccount(id, true)] : await searchConfirmed(query);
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
    <Row fillWidth horizontal="center" paddingY="40" paddingX="16">
      <Column maxWidth="l" gap="24">
        <RevealFx translateY={-0.5}>
          <Row fillWidth horizontal="between" vertical="center" gap="16" wrap>
            <Row gap="16" vertical="center">
              <Row
                center
                radius="m"
                background="brand-alpha-weak"
                border="brand-alpha-medium"
                style={{ width: 56, height: 56, flexShrink: 0 }}
              >
                <Icon name="navScrapers" size="l" onBackground="brand-strong" />
              </Row>
              <Column gap="4">
                <Text as="h1" textVariant="heading-strong-xl">
                  {t("scrapers.lookup.title")}
                </Text>
                <Text
                  textVariant="body-default-m"
                  onBackground="neutral-weak"
                  style={{ maxWidth: "40rem" }}
                >
                  {t("scrapers.lookup.intro")}
                </Text>
              </Column>
            </Row>
            {viewerId && (
              <Button href="/profile/standing" variant="secondary" prefixIcon="shield">
                {t("scrapers.lookup.myStanding")}
              </Button>
            )}
          </Row>
        </RevealFx>

        {!viewerId ? (
          <SignInPrompt description={t("scrapers.lookup.signIn")} />
        ) : (
          <>
            <Panel>
              <form method="get" action="/scrapers">
                <Column gap="8">
                  <div className={styles.search}>
                    <Column flex={1} minWidth={0}>
                      <Input
                        id="scraper-query"
                        name="q"
                        defaultValue={query}
                        label={t("scrapers.lookup.label")}
                        autoComplete="off"
                        maxLength={100}
                        prefix={<Icon name="search" size="xs" onBackground="neutral-weak" />}
                      />
                    </Column>
                    <Button type="submit" size="l" prefixIcon="search">
                      {t("scrapers.lookup.submit")}
                    </Button>
                  </div>
                  <Text textVariant="body-default-xs" onBackground="neutral-weak">
                    {t("scrapers.lookup.hint")}
                  </Text>
                </Column>
              </form>
            </Panel>

            <div className={styles.layout}>
              <Column gap="16" minWidth={0}>
                {outcome.kind === "idle" && (
                  <Panel className={styles.placeholder}>
                    <Column gap="8" horizontal="center" paddingY="24">
                      <Icon name="search" size="l" onBackground="neutral-weak" />
                      <Text textVariant="heading-strong-s">
                        {t("scrapers.lookup.placeholderTitle")}
                      </Text>
                      <Text textVariant="body-default-s" onBackground="neutral-weak" align="center">
                        {t("scrapers.lookup.placeholderText")}
                      </Text>
                    </Column>
                  </Panel>
                )}
                {outcome.kind === "error" && (
                  <Feedback
                    tone={outcome.message === "noResults" ? "info" : "danger"}
                    description={t(`scrapers.lookup.${outcome.message}`)}
                  />
                )}
                {outcome.kind === "results" &&
                  outcome.accounts.map((account) => (
                    <LookupResult
                      key={account.userId}
                      account={account}
                      mine={account.userId === viewerId}
                    />
                  ))}
              </Column>

              <Column gap="16" minWidth={0}>
                <Panel>
                  <Text textVariant="heading-strong-s" as="h2">
                    {t("scrapers.lookup.statusesTitle")}
                  </Text>
                  {STATUSES.map((status) => (
                    <Column key={status} gap="8">
                      <Row>
                        <Tag size="s" tone={STATUS_SCHEME[status]}>
                          {t(`scrapers.lookup.status.${status}`)}
                        </Tag>
                      </Row>
                      <Text textVariant="body-default-s" onBackground="neutral-weak">
                        {t(`scrapers.lookup.explain.${status}`)}
                      </Text>
                    </Column>
                  ))}
                </Panel>
                <Panel>
                  <Text textVariant="heading-strong-s" as="h2">
                    {t("scrapers.lookup.howItWorks")}
                  </Text>
                  <Text textVariant="body-default-s" onBackground="neutral-weak">
                    {t("scrapers.lookup.howItWorksText")}
                  </Text>
                </Panel>
              </Column>
            </div>
          </>
        )}
      </Column>
    </Row>
  );
}
