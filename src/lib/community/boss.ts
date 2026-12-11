import "server-only";
import { prisma } from "@/lib/db/db";
import type { Prisma } from "@prisma/client";
import {
  type BossSettings,
  type RpgSettings,
  BOSS_LIMITS,
  isBossTier,
  normalizeBossSettings,
  normalizeRpgSettings,
} from "@/lib/db/types/Boss";

/**
 * The RPG and the raid boss live in `Guild.rpgSettings` and `bossSettings` (JSON) and in the tables
 * `BossDef` etc. that the bot reads on its own; the bot picks a change up within half a minute.
 */
export async function readRpgSettings(guildId: string): Promise<RpgSettings> {
  const row = await prisma.guild.findUnique({
    where: { id: guildId },
    select: { rpgSettings: true },
  });
  return normalizeRpgSettings(row?.rpgSettings);
}

export async function writeRpgSettings(guildId: string, value: RpgSettings): Promise<void> {
  await prisma.guild.upsert({
    where: { id: guildId },
    update: { rpgSettings: value as unknown as Prisma.InputJsonValue },
    create: { id: guildId, rpgSettings: value as unknown as Prisma.InputJsonValue },
  });
}

export async function readBossSettings(guildId: string): Promise<BossSettings> {
  const row = await prisma.guild.findUnique({
    where: { id: guildId },
    select: { bossSettings: true },
  });
  return normalizeBossSettings(row?.bossSettings);
}

export async function writeBossSettings(guildId: string, value: BossSettings): Promise<void> {
  await prisma.guild.upsert({
    where: { id: guildId },
    update: { bossSettings: value as unknown as Prisma.InputJsonValue },
    create: { id: guildId, bossSettings: value as unknown as Prisma.InputJsonValue },
  });
}

export interface BossDefInfo {
  id: string;
  name: string;
  tier: "light" | "medium" | "heavy";
  baseHp: number;
  pool: number;
  enabled: boolean;
  /** The picture as a data URL (cut to 440 × 440 when uploaded), or null. */
  image: string | null;
}

/** The bosses a server made, oldest first. */
export async function listBossDefs(guildId: string): Promise<BossDefInfo[]> {
  const rows = await prisma.bossDef.findMany({ where: { guildId }, orderBy: { createdAt: "asc" } });
  return rows.flatMap((row) =>
    isBossTier(row.tier)
      ? [
          {
            id: row.id,
            name: row.name,
            tier: row.tier,
            baseHp: row.baseHp,
            pool: row.pool,
            enabled: row.enabled,
            image: row.image
              ? `data:image/webp;base64,${Buffer.from(row.image).toString("base64")}`
              : null,
          },
        ]
      : [],
  );
}

export interface BossDefInput {
  name: string;
  tier: "light" | "medium" | "heavy";
  baseHp: number;
  pool: number;
  enabled: boolean;
}

/** `null` when the values are fine, otherwise which one is not. */
export function validateBossDef(input: Partial<BossDefInput>): "name" | "tier" | "hp" | "pool" | null {
  const name = (input.name ?? "").trim();
  if (name.length < 1 || name.length > BOSS_LIMITS.name) return "name";
  if (!isBossTier(input.tier)) return "tier";
  const hp = BOSS_LIMITS.baseHp;
  if (!Number.isInteger(input.baseHp) || input.baseHp! < hp.min || input.baseHp! > hp.max) return "hp";
  const pool = BOSS_LIMITS.pool;
  if (!Number.isInteger(input.pool) || input.pool! < pool.min || input.pool! > pool.max) return "pool";
  return null;
}

export type CreateDefResult = { ok: true; id: string } | { ok: false; error: "limit" };

/**
 * Create a boss. The count and the insert run under one lock per server, so two requests at once
 * cannot get past the limit.
 */
export async function createBossDef(
  guildId: string,
  input: BossDefInput,
  image: Buffer | null,
  limit: number,
): Promise<CreateDefResult> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`bossdef:${guildId}`}))`;
    // A server that has no row yet gets one, so the boss has something to hang on.
    await tx.guild.upsert({ where: { id: guildId }, update: {}, create: { id: guildId } });
    if ((await tx.bossDef.count({ where: { guildId } })) >= limit) return { ok: false as const, error: "limit" as const };
    const row = await tx.bossDef.create({
      data: {
        guildId,
        name: input.name.trim(),
        tier: input.tier,
        baseHp: input.baseHp,
        pool: input.pool,
        enabled: input.enabled,
        image: image ? new Uint8Array(image) : null,
      },
      select: { id: true },
    });
    return { ok: true as const, id: row.id };
  });
}

export async function updateBossDef(
  guildId: string,
  id: string,
  input: BossDefInput,
  image: { set: Buffer } | { remove: true } | null,
): Promise<boolean> {
  const { count } = await prisma.bossDef.updateMany({
    where: { id, guildId },
    data: {
      name: input.name.trim(),
      tier: input.tier,
      baseHp: input.baseHp,
      pool: input.pool,
      enabled: input.enabled,
      ...(image && "set" in image ? { image: new Uint8Array(image.set) } : {}),
      ...(image && "remove" in image ? { image: null } : {}),
    },
  });
  return count === 1;
}

export async function deleteBossDef(guildId: string, id: string): Promise<boolean> {
  const { count } = await prisma.bossDef.deleteMany({ where: { id, guildId } });
  return count === 1;
}
