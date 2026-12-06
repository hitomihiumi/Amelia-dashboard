"use client";

import { RevealFx } from "@once-ui-system/fx";
import type { ComponentProps } from "react";

/** Pause between neighbouring blocks, in ms. */
export const CASCADE_STEP = 70;
/** After this many blocks the rest appear together, so long pages don't crawl. */
const CASCADE_MAX = 10;

/** Delay of the n-th block of a page. Every page uses it, so the cascade looks the same everywhere. */
export function cascadeDelay(index: number, base = 0): number {
  return base + Math.min(Math.max(index, 0), CASCADE_MAX) * CASCADE_STEP;
}

type RevealProps = Omit<ComponentProps<typeof RevealFx>, "delay"> & {
  /** Position in the page, 0 for the first block. */
  index?: number;
  /** Extra wait before the whole cascade starts, in ms. */
  base?: number;
};

/** `RevealFx` with the site-wide cascade timing: block n starts n steps after the first. */
export function Reveal({ index = 0, base = 0, ...rest }: RevealProps) {
  return <RevealFx translateY={-0.5} duration={450} {...rest} delay={cascadeDelay(index, base)} />;
}
