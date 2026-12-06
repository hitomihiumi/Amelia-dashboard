export type GuildActionState = {
  ok: boolean;
  error?: string;
  roleId?: string;
  /** Notes about the Discord AutoMod rules after a save: what Discord refused or shortened. */
  automod?: { messages: string[] };
  /** Saved, but a follow-up step did not go through (shown next to the success message). */
  warning?: string;
} | null;
