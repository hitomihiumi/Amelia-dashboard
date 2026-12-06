import React from "react";
import Link from "next/link";
import { Button, Column, Grid, Row, Tag, Text, Card } from "@once-ui-system/core";
import { Reveal } from "@/components/layout/Reveal";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { getFormatters, getT } from "@/i18n/server";
import {
  NEWS_CATEGORIES,
  NEWS_PAGE_SIZE,
  getPublishedPosts,
  isNewsCategory,
} from "@/lib/news/news";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; page?: string }>;
}): Promise<Metadata> {
  const t = await getT();
  const query = await searchParams;

  return pageMetadata({
    title: t("site.news.title"),
    description: t("site.news.metaDescription"),
    path: "/news",
    // Filtered and paged views repeat the same posts; the posts themselves are in the sitemap.
    noindex: Boolean(query.category) || (Number(query.page) || 1) > 1,
  });
}

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; page?: string }>;
}) {
  const t = await getT();
  const format = await getFormatters();
  const query = await searchParams;
  const category = isNewsCategory(query.category) ? query.category : null;
  const page = Math.max(1, Number(query.page) || 1);

  const { posts, total } = await getPublishedPosts({ category, page });
  const pages = Math.max(1, Math.ceil(total / NEWS_PAGE_SIZE));

  const href = (next: { category?: string | null; page?: number }) => {
    const params = new URLSearchParams();
    const nextCategory = next.category === undefined ? category : next.category;
    if (nextCategory) params.set("category", nextCategory);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    const search = params.toString();
    return search ? `/news?${search}` : "/news";
  };

  return (
    <Row fillWidth horizontal="center" paddingY="40" paddingX="16">
      <Column maxWidth="l" gap="32">
        <Reveal index={0}>
          <Column gap="8">
            <Text as="h1" textVariant="display-strong-xs">
              {t("site.news.title")}
            </Text>
            <Text textVariant="body-default-m" onBackground="neutral-medium">
              {t("site.news.subtitle")}
            </Text>
          </Column>
        </Reveal>

        <Reveal index={1}>
          <Row gap="8" wrap>
            <Button
              size="s"
              variant={category === null ? "primary" : "secondary"}
              href={href({ category: null, page: 1 })}
            >
              {t("site.news.all")}
            </Button>
            {NEWS_CATEGORIES.map((item) => (
              <Button
                key={item}
                size="s"
                variant={category === item ? "primary" : "secondary"}
                href={href({ category: item, page: 1 })}
              >
                {t(`site.news.categories.${item}`)}
              </Button>
            ))}
          </Row>
        </Reveal>

        <Reveal index={2}>
          {posts.length === 0 && (
            <Text textVariant="body-default-m" onBackground="neutral-weak">
              {t("site.news.empty")}
            </Text>
          )}
        </Reveal>

        <Grid columns={3} m={{ columns: 2 }} s={{ columns: 1 }} gap="16" fillWidth>
          {posts.map((post, idx) => (
            <Reveal key={post.id} index={3 + idx}>
              <Card
                direction="column"
                fill
                gap="12"
                padding="16"
                radius="l"
                border="neutral-medium"
                background="surface"
                key={post.id}
                href={`/news/${post.slug}`}
              >
                {post.coverUrl && (
                  // A plain <img>: covers can live on any host, which next/image would refuse.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={post.coverUrl}
                    alt={post.title}
                    loading="lazy"
                    style={{
                      width: "100%",
                      aspectRatio: "16 / 9",
                      objectFit: "cover",
                      borderRadius: "var(--radius-m)",
                    }}
                  />
                )}
                <Row gap="8" vertical="center" wrap>
                  <Tag tone="neutral">
                    {isNewsCategory(post.category)
                      ? t(`site.news.categories.${post.category}`)
                      : post.category}
                  </Tag>
                  <Text textVariant="body-default-xs" onBackground="neutral-weak">
                    {format.date(post.publishedAt ?? post.createdAt, { dateStyle: "long" })}
                  </Text>
                </Row>
                <Text as="h2" textVariant="heading-strong-s">
                  {post.title}
                </Text>
                {post.summary && (
                  <Text textVariant="body-default-s" onBackground="neutral-weak">
                    {post.summary}
                  </Text>
                )}
              </Card>
            </Reveal>
          ))}
        </Grid>

        <Reveal index={3 + posts.length}>
          {pages > 1 && (
            <Row fillWidth center gap="8">
              <Button
                size="s"
                variant="secondary"
                disabled={page <= 1}
                href={href({ page: page - 1 })}
              >
                {t("site.news.previous")}
              </Button>
              <Text textVariant="body-default-s" onBackground="neutral-weak">
                {t("site.news.page", { page, pages })}
              </Text>
              <Button
                size="s"
                variant="secondary"
                disabled={page >= pages}
                href={href({ page: page + 1 })}
              >
                {t("site.news.next")}
              </Button>
            </Row>
          )}
        </Reveal>
      </Column>
    </Row>
  );
}
