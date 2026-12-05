import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/db";
import { RedisService } from "@/lib/db/redis";

export const dynamic = "force-dynamic";

/**
 * Previews made by chat apps when a link is posted are not someone copying the channel: Discord
 * itself fetches links, and so do other messengers when a copy is shared.
 */
const PREVIEW_BOTS =
  /discordbot|twitterbot|facebookexternalhit|slackbot|telegrambot|whatsapp|linkedinbot/i;

/** One visit per address and beacon per hour is enough to see a leak, and keeps floods out. */
const DEDUPE_SECONDS = 3600;

function hashAddress(address: string): string {
  const salt = process.env.BEACON_SALT || process.env.NEXTAUTH_SECRET || "amelia";
  return createHash("sha256").update(`${salt}:${address}`).digest("hex").slice(0, 32);
}

function refererHost(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value).host.slice(0, 100);
  } catch {
    return null;
  }
}

/**
 * Beacon of an anti-scraper trap (`/antiscraper honeypot`). The link sits in a bait nobody should
 * open: a visit means the channel was copied somewhere. Every visitor lands on the home page, so the
 * link gives nothing away; unknown tokens behave the same.
 */
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const home = NextResponse.redirect(new URL("/", request.url), 302);
  const token = (await params).token;
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(token)) return home;

  const userAgent = request.headers.get("user-agent") ?? "";
  if (PREVIEW_BOTS.test(userAgent)) return home;

  try {
    const beacon = await prisma.scraperBeacon.findUnique({
      where: { id: token },
      select: { id: true },
    });
    if (!beacon) return home;

    const address =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    const ipHash = hashAddress(address);

    const fresh = await RedisService.getClient()
      .set(`beacon:${token}:${ipHash}`, "1", "EX", DEDUPE_SECONDS, "NX")
      .catch(() => "OK");
    if (!fresh) return home;

    await prisma.scraperBeaconHit.create({
      data: {
        beaconId: token,
        ipHash,
        userAgent: userAgent.slice(0, 200) || null,
        referer: refererHost(request.headers.get("referer")),
      },
    });
  } catch (error) {
    console.error("[Beacon]:", error);
  }
  return home;
}
