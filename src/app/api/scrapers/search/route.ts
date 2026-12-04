import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { lookupAccount, parseUserId, searchConfirmed } from "@/lib/antiScraper/public";
import { allowLookup } from "@/lib/antiScraper/rateLimit";

export const dynamic = "force-dynamic";

/**
 * `?q=` an id or a mention (anyone), or a username (signed-in callers, confirmed accounts only).
 * Answers `{ results: [...] }`. Rate limited.
 */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  if (!query) return NextResponse.json({ error: "missing_query" }, { status: 400 });

  const session = await getServerSession(authOptions);
  const signedIn = Boolean(session?.user?.id);
  const id = parseUserId(query);
  if (!id && !signedIn) return NextResponse.json({ error: "sign_in_required" }, { status: 401 });

  if (!(await allowLookup(session?.user?.id ?? null))) {
    return NextResponse.json(
      { error: "rate_limited" },
      { status: 429, headers: { "Retry-After": "600" } },
    );
  }

  try {
    const results = id ? [await lookupAccount(id, signedIn)] : await searchConfirmed(query);
    return NextResponse.json({ results }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[API scrapers search]:", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
