"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Text, Spinner, Column } from "@once-ui-system/core";
import { useT } from "@/i18n/client";
import { afterLoginPath } from "@/lib/afterLogin";

export default function OAuthPopupClosePage() {
  const t = useT();
  const searchParams = useSearchParams();
  // Anyone can put anything in the link, a `javascript:` address included.
  const next = afterLoginPath(searchParams.get("next"));
  const [showManualClose, setShowManualClose] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isPopup = window.opener !== null && window.opener !== window;

    if (isPopup) {
      const channel = new BroadcastChannel("amelia_auth_channel");
      channel.postMessage({ type: "oauth_done", next });
      channel.close();

      localStorage.setItem("amelia_auth_sync", Date.now().toString());
      localStorage.setItem("amelia_auth_next", next);

      window.close();

      const timer = setTimeout(() => setShowManualClose(true), 2000);
      return () => clearTimeout(timer);
    } else {
      window.location.replace(next);
    }
  }, [next]);

  return (
    <Column center fill gap="16">
      <Spinner size="l" />
      <Text textVariant="body-default-s" onBackground="neutral-strong">
        {t("common.auth.finishingLogin")}
      </Text>

      {showManualClose && (
        <Text textVariant="body-default-xs" onBackground="danger-medium">
          If this page doesn't close automatically, please close it manually and return to the
          original tab.
        </Text>
      )}
    </Column>
  );
}
