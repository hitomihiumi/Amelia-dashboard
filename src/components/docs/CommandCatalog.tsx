"use client";

import { Column, Grid, Icon, Input, InlineCode, Row, Tag, Text } from "@once-ui-system/core";
import { useMemo, useState } from "react";
import { COMMANDS, type CommandCategory, commandPath, groupPrefix } from "@/content/commands";
import { useLocale, useT } from "@/i18n/client";

const ORDER: CommandCategory[] = [
  "mod",
  "eco",
  "user",
  "ai",
  "setting",
  "custom",
  "antiscraper",
  "util",
  "bot",
  "root",
];

/** Every slash command with a search box and a filter by category. */
export function CommandCatalog() {
  const t = useT();
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CommandCategory | null>(null);

  const present = useMemo(() => ORDER.filter((c) => COMMANDS.some((x) => x.category === c)), []);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\//, "").replace(/\s+/g, " ");
    const sorted = [...COMMANDS].sort(
      (a, b) =>
        ORDER.indexOf(a.category) - ORDER.indexOf(b.category) || a.name.localeCompare(b.name),
    );
    return sorted.filter((c) => {
      if (category && c.category !== category) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        commandPath(c).slice(1).includes(q) ||
        c.description[locale].toLowerCase().includes(q) ||
        c.options.some((o) => o.toLowerCase().includes(q))
      );
    });
  }, [query, category, locale]);

  // `list` is already sorted by category, so a group is a run of equal categories.
  const groups = useMemo(() => {
    const out: { category: CommandCategory; commands: typeof list }[] = [];
    for (const c of list) {
      const last = out[out.length - 1];
      if (last?.category === c.category) last.commands.push(c);
      else out.push({ category: c.category, commands: [c] });
    }
    return out;
  }, [list]);

  return (
    <Column fillWidth gap="16" marginTop="16" marginBottom="24">
      <Input
        id="command-search"
        label={t("docs.catalog.search")}
        value={query}
        onChange={(e) => setQuery(e.currentTarget.value)}
        prefix={<Icon name="search" size="xs" />}
      />

      <Row fillWidth gap="8" wrap role="group" aria-label={t("docs.catalog.search")}>
        <Tag
          selected={category === null}
          onClick={() => setCategory(null)}
          label={t("docs.catalog.all")}
        />
        {present.map((c) => (
          <Tag
            key={c}
            selected={category === c}
            onClick={() => setCategory(category === c ? null : c)}
            label={t(`docs.catalog.categories.${c}`)}
          />
        ))}
      </Row>

      <Text textVariant="body-default-s" onBackground="neutral-weak" aria-live="polite">
        {t("docs.catalog.count", { count: list.length })}
      </Text>

      {list.length === 0 ? (
        <Text onBackground="neutral-medium">{t("docs.catalog.empty")}</Text>
      ) : (
        groups.map(({ category: group, commands }) => {
          const prefix = groupPrefix(group);
          return (
            <Column
              key={group}
              fillWidth
              gap="8"
              as="section"
              aria-labelledby={`commands-${group}`}
            >
              <Row gap="12" vertical="center" wrap marginTop="8">
                <Text id={`commands-${group}`} textVariant="heading-strong-m">
                  {t(`docs.catalog.categories.${group}`)}
                </Text>
                {prefix && <InlineCode>{prefix} …</InlineCode>}
              </Row>
              <Grid fillWidth columns="1" gap="8">
                {commands.map((c) => (
                  <Column
                    key={`${c.category}-${c.name}`}
                    fillWidth
                    gap="8"
                    padding="16"
                    radius="m"
                    border="neutral-medium"
                    background="surface"
                  >
                    <Row gap="12" vertical="center" wrap>
                      <InlineCode>{commandPath(c)}</InlineCode>
                    </Row>
                    <Text textVariant="body-default-m" onBackground="neutral-strong">
                      {c.description[locale]}
                    </Text>
                    {c.options.length > 0 && (
                      <Row gap="8" vertical="center" wrap>
                        <Text textVariant="label-default-xs" onBackground="neutral-weak">
                          {t("docs.catalog.options")}
                        </Text>
                        {c.options.map((o) => (
                          <InlineCode key={o}>{o}</InlineCode>
                        ))}
                      </Row>
                    )}
                  </Column>
                ))}
              </Grid>
            </Column>
          );
        })
      )}
    </Column>
  );
}
