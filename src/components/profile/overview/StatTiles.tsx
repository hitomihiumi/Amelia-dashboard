import {
  Column,
  Grid,
  Icon,
  Row,
  Text,
} from "@once-ui-system/core";
import { RevealFx } from "@once-ui-system/fx";
import styles from "@/components/profile/Profile.module.scss";
import type { IconName } from "@/resources/icons";

export interface StatTileData {
  icon: IconName;
  label: string;
  value: string;
  hint: string;
}

/** The headline numbers of the profile: label with icon, the number, a line of context. */
export function StatTiles({ items, start = 0 }: { items: StatTileData[]; start: number }) {
  return (
    <Grid
      fillWidth
      gap="16"
      style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))" }}
    >
      {items.map((item) => (
        <RevealFx
          delay={300 + 100 * (start + items.indexOf(item))}
          translateY={-0.5}
          fill
          key={item.label}
        >
          <Column
            gap="12"
            padding="20"
            radius="l"
            border="neutral-alpha-medium"
            background="surface"
            minWidth={0}
            fill
          >
            <Row gap="8" vertical="center">
              <Icon name={item.icon} size="s" onBackground="neutral-weak" />
              <Text
                textVariant="label-default-s"
                onBackground="neutral-weak"
                className={styles.eyebrow}
              >
                {item.label}
              </Text>
            </Row>
            <Text textVariant="heading-strong-xl" style={{ fontVariantNumeric: "tabular-nums" }}>
              {item.value}
            </Text>
            <Text textVariant="body-default-xs" onBackground="neutral-weak">
              {item.hint}
            </Text>
          </Column>
        </RevealFx>
      ))}
    </Grid>
  );
}
