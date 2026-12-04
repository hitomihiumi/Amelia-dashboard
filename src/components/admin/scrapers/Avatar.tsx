import React from "react";
import styles from "./Scrapers.module.scss";

/** The account's avatar, or its first letter. */
export function Avatar({
  url,
  name,
  large,
}: { url: string | null; name: string; large?: boolean }) {
  if (!url) {
    return (
      <span className={`${styles.avatarFallback} ${large ? styles.avatarLarge : ""}`} aria-hidden>
        {Array.from(name)[0]?.toUpperCase() ?? "?"}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      width={large ? 64 : 40}
      height={large ? 64 : 40}
      className={`${styles.avatar} ${large ? styles.avatarLarge : ""}`}
      loading="lazy"
    />
  );
}
