"use client";

import { SegmentedControl } from "@once-ui-system/core";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { useT } from "@/i18n/client";

/** Chooses the period of the statistics page; the choice lives in the address (`?days=`). */
export function PeriodSwitch({ value, periods }: { value: number; periods: readonly number[] }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  return (
    <SegmentedControl
      semantics="radio"
      aria-label={t("statistics.period.label")}
      aria-busy={pending}
      value={String(value)}
      buttons={periods.map((days) => ({
        value: String(days),
        label: t("statistics.period.days", { days }),
      }))}
      onValueChange={(next) =>
        startTransition(() => router.replace(`${pathname}?days=${next}`, { scroll: false }))
      }
    />
  );
}
