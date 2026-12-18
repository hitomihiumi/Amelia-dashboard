/**
 * Settings of transfers (`/pay`), daily quests and marriages.
 *
 * Mirrored from the bot repository (`src/types/helpers/{NormalizeUtil,TransferSchema,QuestSchema,MarriageSchema}.ts`):
 * keep both copies in sync. They are stored in the `transferSettings`, `questSettings` and
 * `marriageSettings` columns of `Guild`; see `docs/{TRANSFERS,QUESTS,MARRIAGE}.md` there.
 */

/** A stored JSON value as an object, whatever was written there. */
export function asRecord(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
}

/** A whole number inside `[min, max]`; anything else becomes `fallback`. */
export function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const number = typeof value === "number" && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.min(max, Math.max(min, number));
}

/** A Discord snowflake, or `null`. */
export function snowflakeOrNull(value: unknown): string | null {
  return typeof value === "string" && /^\d{15,25}$/.test(value) ? value : null;
}

// ---- Transfers ----

/**
 * Settings of the transfers between members (`/pay`), stored in `Guild.transferSettings`
 * (`economy.transfers`). See `docs/TRANSFERS.md`.
 */
export interface TransferSettings {
  enabled: boolean;
  /** Smallest amount one transfer may carry. */
  min_amount: number;
  /** Largest amount one transfer may carry; 0 means no limit. */
  max_amount: number;
  /** Share of the amount the server keeps (the money disappears), in percent. */
  fee_percent: number;
  /** How much one member may send in 24 hours; 0 means no limit. */
  daily_limit: number;
}

export const TRANSFER_LIMITS = {
  amount: { min: 1, max: 1_000_000_000 },
  fee_percent: { min: 0, max: 50 },
};

export const DEFAULT_TRANSFER_SETTINGS: TransferSettings = {
  enabled: false,
  min_amount: 1,
  max_amount: 0,
  fee_percent: 0,
  daily_limit: 0,
};

/** Fills the gaps of a stored value and keeps the numbers in range. */
export function normalizeTransferSettings(raw: unknown): TransferSettings {
  const value = asRecord(raw);
  const defaults = DEFAULT_TRANSFER_SETTINGS;
  const { amount, fee_percent } = TRANSFER_LIMITS;

  const min = clampInt(value.min_amount, amount.min, amount.max, defaults.min_amount);
  let max = clampInt(value.max_amount, 0, amount.max, defaults.max_amount);
  // A maximum below the minimum would forbid every transfer: it means "no limit" instead.
  if (max !== 0 && max < min) max = 0;

  return {
    enabled: value.enabled === true,
    min_amount: min,
    max_amount: max,
    fee_percent: clampInt(
      value.fee_percent,
      fee_percent.min,
      fee_percent.max,
      defaults.fee_percent,
    ),
    daily_limit: clampInt(value.daily_limit, 0, amount.max, defaults.daily_limit),
  };
}

// ---- Quests ----

/** What a quest asks for. Every type has a hook somewhere in the bot (`helpers/quests/tracker.ts`). */
export const QUEST_TYPES = [
  "messages",
  "voice_minutes",
  "work",
  "claim",
  "pay",
  "reactions",
] as const;

export type QuestType = (typeof QUEST_TYPES)[number];

export function isQuestType(value: unknown): value is QuestType {
  return typeof value === "string" && (QUEST_TYPES as readonly string[]).includes(value);
}

/**
 * Settings of the daily quests, stored in `Guild.questSettings` (`economy.quests`).
 * See `docs/QUESTS.md`.
 */
export interface QuestSettings {
  enabled: boolean;
  /** How many quests a member gets every day. */
  per_day: number;
  /** What a quest of average difficulty pays (easier ones pay less, harder ones more). */
  reward: number;
  /** What finishing every quest of the day pays on top. */
  bonus: number;
  /** Hours added to UTC to find where a day starts and ends on this server. */
  utc_offset: number;
  /** The kinds of quests that may be drawn. */
  types: QuestType[];
  /** Extra bonus, in percent, for every earlier day in a row on which the whole day was finished. 0 = no streaks. */
  streak_percent: number;
  /** How many earlier days count towards the streak bonus. */
  streak_max_days: number;
}

export const QUEST_LIMITS = {
  per_day: { min: 1, max: 5 },
  reward: { min: 1, max: 1_000_000 },
  bonus: { min: 0, max: 10_000_000 },
  utc_offset: { min: -12, max: 14 },
  streak_percent: { min: 0, max: 100 },
  streak_max_days: { min: 1, max: 30 },
};

export const DEFAULT_QUEST_SETTINGS: QuestSettings = {
  enabled: false,
  per_day: 3,
  reward: 200,
  bonus: 500,
  utc_offset: 0,
  types: [...QUEST_TYPES],
  streak_percent: 10,
  streak_max_days: 7,
};

/** Fills the gaps of a stored value and keeps the numbers in range. */
export function normalizeQuestSettings(raw: unknown): QuestSettings {
  const value = asRecord(raw);
  const defaults = DEFAULT_QUEST_SETTINGS;
  const limits = QUEST_LIMITS;

  // An empty list would leave nothing to draw: it falls back to every type.
  const types = Array.isArray(value.types)
    ? QUEST_TYPES.filter((type) => (value.types as unknown[]).includes(type))
    : [];

  return {
    enabled: value.enabled === true,
    per_day: clampInt(value.per_day, limits.per_day.min, limits.per_day.max, defaults.per_day),
    reward: clampInt(value.reward, limits.reward.min, limits.reward.max, defaults.reward),
    bonus: clampInt(value.bonus, limits.bonus.min, limits.bonus.max, defaults.bonus),
    utc_offset: clampInt(
      value.utc_offset,
      limits.utc_offset.min,
      limits.utc_offset.max,
      defaults.utc_offset,
    ),
    types: types.length > 0 ? types : [...QUEST_TYPES],
    streak_percent: clampInt(
      value.streak_percent,
      limits.streak_percent.min,
      limits.streak_percent.max,
      defaults.streak_percent,
    ),
    streak_max_days: clampInt(
      value.streak_max_days,
      limits.streak_max_days.min,
      limits.streak_max_days.max,
      defaults.streak_max_days,
    ),
  };
}

// ---- Marriage ----

/**
 * Settings of the marriages, stored in `Guild.marriageSettings` (`economy.marriage`).
 * See `docs/MARRIAGE.md`.
 */
export interface MarriageSettings {
  enabled: boolean;
  /** Paid by the one who proposes, when the answer is yes. */
  cost: number;
  /** Paid by the one who files for divorce. */
  divorce_cost: number;
  /** Role both spouses get while they are married. */
  role_id: string | null;
  /** Where the weddings and the anniversaries are announced; nowhere when `null`. */
  announce_channel: string | null;
}

export const MARRIAGE_LIMITS = {
  cost: { min: 0, max: 1_000_000_000 },
};

export const DEFAULT_MARRIAGE_SETTINGS: MarriageSettings = {
  enabled: false,
  cost: 0,
  divorce_cost: 0,
  role_id: null,
  announce_channel: null,
};

/** Fills the gaps of a stored value and keeps the numbers in range. */
export function normalizeMarriageSettings(raw: unknown): MarriageSettings {
  const value = asRecord(raw);
  const defaults = DEFAULT_MARRIAGE_SETTINGS;
  const { cost } = MARRIAGE_LIMITS;

  return {
    enabled: value.enabled === true,
    cost: clampInt(value.cost, cost.min, cost.max, defaults.cost),
    divorce_cost: clampInt(value.divorce_cost, cost.min, cost.max, defaults.divorce_cost),
    role_id: snowflakeOrNull(value.role_id),
    announce_channel: snowflakeOrNull(value.announce_channel),
  };
}
