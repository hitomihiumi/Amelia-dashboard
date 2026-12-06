import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { lookupAccount, parseUserId } from "@/lib/antiScraper/public";
import { allowLookup } from "@/lib/antiScraper/rateLimit";

export const dynamic = "force-dynamic";

/**
 * Check of one account, for signed-in people: `{ userId, status: "none" | "suspected" | "confirmed", ... }`.
 * Rate limited per account.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const session = await getServerSession(authOptions);
  const viewerId = session?.user?.id;
  if (!viewerId) return NextResponse.json({ error: "sign_in_required" }, { status: 401 });

  const id = parseUserId((await params).userId);
  if (!id) return NextResponse.json({ error: "invalid_id" }, { status: 400 });

  if (!(await allowLookup(viewerId))) {
    return NextResponse.json(
      { error: "rate_limited" },
      { status: 429, headers: { "Retry-After": "600" } },
    );
  }

  try {
    return NextResponse.json(await lookupAccount(id, true), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[API scrapers]:", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
