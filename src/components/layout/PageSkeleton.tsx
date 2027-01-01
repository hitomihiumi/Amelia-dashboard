import { Column, Row, Skeleton } from "@once-ui-system/core";
import { getT } from "@/i18n/server";

/**
 * What `loading.tsx` shows while a page waits for the database or Discord: a title block and a few
 * cards. Next prefetches it with the link, so a click answers at once instead of freezing the old page.
 *
 * Only for the signed-in sections. A page behind it has already answered 200 when it calls
 * `notFound()`, which public pages (news, docs) must not do to search engines.
 */
export async function PageSkeleton({ cards = 3 }: { cards?: number }) {
  const t = await getT();

  return (
    <Column fillWidth gap="24" role="status" aria-label={t("common.state.loading")}>
      <Column fillWidth gap="12">
        <Skeleton shape="line" size="xs" width="6rem" />
        <Skeleton shape="line" size="l" width="16rem" maxWidth="100%" />
        <Skeleton shape="line" size="s" width="28rem" maxWidth="100%" />
      </Column>
      {Array.from({ length: cards }, (_, index) => (
        <Column
          key={index}
          fillWidth
          gap="16"
          padding="24"
          radius="l"
          border="neutral-medium"
          background="surface"
        >
          <Row fillWidth gap="12" vertical="center">
            <Skeleton shape="circle" size="m" delay={index * 100} />
            <Skeleton shape="line" size="m" width="12rem" maxWidth="60%" delay={index * 100} />
          </Row>
          <Skeleton shape="line" size="s" width="100%" delay={index * 100} />
          <Skeleton shape="line" size="s" width="70%" delay={index * 100} />
        </Column>
      ))}
    </Column>
  );
}
