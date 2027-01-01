import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { evaluateIncidents, getStatusSnapshot } from "@/lib/status/status";

export const dynamic = "force-dynamic";

/** Compares without telling by the time it takes how much of the text was right. */
function sameText(a: string, b: string): boolean {
  const digest = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(a), digest(b));
}

/**
 * Health check for an external scheduler (Vercel Cron, systemd timer, uptime
 * monitor). The status page evaluates incidents on render too, but only this
 * catches an outage while nobody is looking at the site.
 */
export async function GET(request: Request) {
  // Vercel Cron sends `CRON_SECRET` on its own; the other one is for any other scheduler.
  const secrets = [process.env.STATUS_CRON_SECRET, process.env.CRON_SECRET].filter(
    (secret): secret is string => Boolean(secret),
  );

  if (secrets.length > 0) {
    const header = request.headers.get("authorization") ?? "";
    if (!secrets.some((secret) => sameText(header, `Bearer ${secret}`))) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
  }

  const snapshot = await getStatusSnapshot();
  await evaluateIncidents(snapshot);

  return NextResponse.json({ ok: true, overall: snapshot.overall, checkedAt: snapshot.checkedAt });
}
