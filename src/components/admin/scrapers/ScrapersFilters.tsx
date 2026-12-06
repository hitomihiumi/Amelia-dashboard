"use client";

import React, { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Input, Row, SegmentedControl } from "@once-ui-system/core";
import { useT } from "@/i18n/client";

type Filter = "queue" | "appeals" | "suspected" | "confirmed" | "cleared" | "all";
type Sort = "score" | "recent";

interface Props {
  search: string;
  filter: Filter;
  sort: Sort;
}

const FILTERS: Filter[] = ["queue", "appeals", "suspected", "confirmed", "cleared", "all"];
const SORTS: Sort[] = ["score", "recent"];

/** Filters live in the URL, so a view can be bookmarked and survives a refresh. */
export function ScrapersFilters({ search, filter, sort }: Props) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [query, setQuery] = useState(search);

  useEffect(() => setQuery(search), [search]);

  const apply = (patch: Partial<Props>) => {
    const next = { search, filter, sort, ...patch };
    const params = new URLSearchParams();
    if (next.search) params.set("q", next.search);
    if (next.filter !== "queue") params.set("filter", next.filter);
    if (next.sort !== "score") params.set("sort", next.sort);
    const text = params.toString();
    startTransition(() =>
      router.replace(text ? `${pathname}?${text}` : pathname, { scroll: false }),
    );
  };

  return (
    <Row wrap gap="12" vertical="center">
      <form
        style={{ flex: 1, minWidth: "16rem" }}
        onSubmit={(event) => {
          event.preventDefault();
          apply({ search: query.trim() });
        }}
      >
        <Input
          id="scrapers-search"
          label={t("adminScrapers.filters.search")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </form>
      <SegmentedControl
        fillWidth={false}
        aria-label={t("adminScrapers.filters.show")}
        value={filter}
        onValueChange={(value) => apply({ filter: value as Filter })}
        buttons={FILTERS.map((value) => ({ value, label: t(`adminScrapers.filter.${value}`) }))}
      />
      <SegmentedControl
        fillWidth={false}
        aria-label={t("adminScrapers.filters.sort")}
        value={sort}
        onValueChange={(value) => apply({ sort: value as Sort })}
        buttons={SORTS.map((value) => ({ value, label: t(`adminScrapers.sort.${value}`) }))}
      />
    </Row>
  );
}
