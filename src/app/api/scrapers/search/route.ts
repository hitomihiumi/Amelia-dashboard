import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { lookupAccount, parseUserId, searchConfirmed } from "@/lib/antiScraper/public";
import { allowLookup } from "@/lib/antiScraper/rateLimit";

export const dynamic = "force-dynamic";

/**
 * `?q=` an id, a mention or a username (confirmed accounts only), for signed-in people.
 * Answers `{ results: [...] }`. Rate limited per account.
 */
export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  const viewerId = session?.user?.id;
  if (!viewerId) return NextResponse.json({ error: "sign_in_required" }, { status: 401 });

  const query = new URL(request.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  if (query.length < 2) return NextResponse.json({ error: "missing_query" }, { status: 400 });

  if (!(await allowLookup(viewerId))) {
    return NextResponse.json(
      { error: "rate_limited" },
      { status: 429, headers: { "Retry-After": "600" } },
    );
  }

  try {
    const id = parseUserId(query);
    const results = id ? [await lookupAccount(id, true)] : await searchConfirmed(query);
    return NextResponse.json({ results }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[API scrapers search]:", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
