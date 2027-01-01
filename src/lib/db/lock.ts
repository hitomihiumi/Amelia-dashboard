import "server-only";

import { prisma } from "@/lib/db/db";
import type { Prisma } from "@prisma/client";

/**
 * Runs `work` in a transaction that holds a named lock, so "check, then write" cannot be passed
 * twice by requests sent at the same moment. The database frees the lock when the transaction ends.
 */
export async function withLock<T>(
  name: string,
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${name}, 0))`;
      return await work(tx);
    },
    { maxWait: 5_000, timeout: 10_000 },
  );
}
