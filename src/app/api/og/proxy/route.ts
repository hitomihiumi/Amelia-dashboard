import { authOptions } from "@/lib/auth";
import { handleOGProxy } from "@once-ui-system/core/server";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";

/**
 * Loads pictures of other sites for the canvas of the banner editor. Only signed-in people get it,
 * and only from pages of this site: open to all, it would serve any picture on the web from our
 * address and at our cost.
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  return handleOGProxy(request, {
    sameOrigin: true,
    cacheControl: "private, max-age=3600",
  });
}
