"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button, Column, Heading, Text } from "@once-ui-system/core";
import { useT } from "@/i18n/client";
import { afterLoginPath } from "@/lib/afterLogin";

function LoginContent() {
  const t = useT();
  const params = useSearchParams();
  const error = params.get("error");
  const next = afterLoginPath(params.get("callbackUrl"));

  return (
    <Column fill center gap="16" paddingX="s">
      <Heading textVariant="heading-strong-l">
        {error ? t("common.auth.failedTitle") : t("common.nav.login")}
      </Heading>
      {error && (
        <Text textVariant="body-default-s" onBackground="neutral-weak">
          {t("common.auth.failedText")} ({error})
        </Text>
      )}
      <Button onClick={() => signIn("discord", { callbackUrl: next })}>
        {error ? t("common.auth.retry") : t("common.nav.login")}
      </Button>
    </Column>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginContent />
    </Suspense>
  );
}
