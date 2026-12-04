import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { lookupAccount, parseUserId } from "@/lib/antiScraper/public";
import { allowLookup } from "@/lib/antiScraper/rateLimit";

export const dynamic = "force-dynamic";

/**
 * Public check of one account: `{ userId, status: "none" | "suspected" | "confirmed", ... }`.
 * Usernames and avatars only for signed-in callers. Rate limited.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const id = parseUserId((await params).userId);
  if (!id) return NextResponse.json({ error: "invalid_id" }, { status: 400 });

  const session = await getServerSession(authOptions);
  if (!(await allowLookup(session?.user?.id ?? null))) {
    return NextResponse.json(
      { error: "rate_limited" },
      { status: 429, headers: { "Retry-After": "600" } },
    );
  }

  try {
    return NextResponse.json(await lookupAccount(id, Boolean(session?.user?.id)), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[API scrapers]:", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
