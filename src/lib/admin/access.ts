import "server-only";

import { cache } from "react";
import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getT } from "@/i18n/server";
import { isSiteAdmin } from "./ids";

export { isSiteAdmin, siteAdminIds } from "./ids";

/** The signed in administrator, or `null` for everyone else. */
export const getSiteAdmin = cache(async (): Promise<{ id: string; name: string } | null> => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !isSiteAdmin(session.user.id)) return null;

  return { id: session.user.id, name: session.user.name ?? session.user.id };
});

/**
 * Gate for the pages of the panel, a 404 for everyone else. Every page awaits it before it reads
 * anything: Next renders a page alongside its layouts, so the check in the layout alone would still
 * send what the page has read.
 */
export async function requireSiteAdminPage(): Promise<{ id: string; name: string }> {
  const admin = await getSiteAdmin();
  if (!admin) notFound();

  return admin;
}

/** Gate for server actions. Returns the admin, or an error to hand back. */
export async function requireSiteAdmin(): Promise<
  { ok: true; admin: { id: string; name: string } } | { ok: false; error: string }
> {
  const admin = await getSiteAdmin();
  if (!admin) return { ok: false, error: (await getT())("admin.errors.accessRequired") };

  return { ok: true, admin };
}
