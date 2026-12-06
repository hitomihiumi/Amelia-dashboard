import { Background, Button, Column, Heading, Text } from "@once-ui-system/core";

import { getT } from "@/i18n/server";
import styles from "./NotFoundCapsule.module.scss";

export async function NotFoundCapsule() {
  const t = await getT();

  return (
    <Column radius={"xl"} overflow={"hidden"} className={styles.notFound}>
      <Background
        fill
        gradient={{
          display: true,
          opacity: 100,
          x: 50,
          y: 0,
          colorStart: "accent-background-strong",
          colorEnd: "static-transparent",
        }}
        position={"absolute"}
      />
      <Background
        fill
        dots={{
          display: true,
          opacity: 60,
          size: "8",
          color: "brand-background-strong",
        }}
        position={"absolute"}
      />
      <Column zIndex={"9"} padding={"xl"}>
        <Text marginBottom="s" textVariant="display-strong-xl">
          404
        </Text>
        <Heading marginBottom="xs" textVariant="display-default-xs">
          {t("common.notFound.title")}
        </Heading>
        <Text onBackground="neutral-weak" marginBottom="m">
          {t("common.notFound.text")}
        </Text>
        <Button href={"/"}>{t("common.actions.backToHome")}</Button>
      </Column>
    </Column>
  );
}
