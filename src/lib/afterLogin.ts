const BASE = "https://same-origin.invalid";

/**
 * Whether an address from a query string may be opened after signing in: only a path of this site.
 * It is parsed the way a browser does, because a check of the text alone lets through addresses
 * such as `/\\evil.example` (browsers read a backslash as a slash) or `/<tab>/evil.example`.
 */
export function isSafeAfterLoginPath(path: string | null | undefined): path is string {
  if (!path?.startsWith("/")) return false;
  try {
    return new URL(path, BASE).origin === BASE;
  } catch {
    return false;
  }
}

/** The address when it is safe, the dashboard otherwise. */
export function afterLoginPath(path: string | null | undefined): string {
  return isSafeAfterLoginPath(path) ? path : "/dashboard";
}
