"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Text,
  useToast,
  Column,
  Grid,
  Line,
  Row,
  Select,
  Tag,
} from "@once-ui-system/core";
import { RevealFx } from "@once-ui-system/fx";
import styles from "./CommandsFrom.module.scss";
import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";
import { updateCommandPermissions } from "./actions";
import { RoleSelect } from "@/components/dashboard/discord/RoleSelect";
import { RolePill } from "@/components/dashboard/discord/RolePill";
import { CommandAccordion } from "@/components/dashboard/CommandAccordion";
import { defaultPermissions, permissionType } from "@/lib/discord/role-style";
import { useRouter } from "next/navigation";
import type { CommandPermission, GuildSchema } from "@/lib/db/types";
import { DiscordRole } from "@/lib/discord/role-style";
import { IconName } from "@/resources/icons";
import { useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";

type Form = GuildSchema["permissions"]["commands"];

interface SingleCommand {
  name: string;
  description: MessageKey;
  defaultPermission: bigint | null;
}

/** The moderation category: every command has its own settings, saved under its own name. */
const MODERATION_CATEGORY = "mod";
/** What the whole category used to require: an old category entry with it counts as untouched. */
const MODERATION_CATEGORY_DEFAULT = permissionType.ModerateMembers;
/** The same, as an earlier dashboard saved it (the number 40 instead of bit 40). */
const LEGACY_MODERATE_MEMBERS = BigInt(40);

const moderationCommands: SingleCommand[] = [
  {
    name: "warn",
    description: "settings.commands.mod.warn",
    defaultPermission: permissionType.ModerateMembers,
  },
  {
    name: "unwarn",
    description: "settings.commands.mod.unwarn",
    defaultPermission: permissionType.ModerateMembers,
  },
  {
    name: "mute",
    description: "settings.commands.mod.mute",
    defaultPermission: permissionType.ModerateMembers,
  },
  {
    name: "unmute",
    description: "settings.commands.mod.unmute",
    defaultPermission: permissionType.ModerateMembers,
  },
  {
    name: "kick",
    description: "settings.commands.mod.kick",
    defaultPermission: permissionType.KickMembers,
  },
  {
    name: "ban",
    description: "settings.commands.mod.ban",
    defaultPermission: permissionType.BanMembers,
  },
  {
    name: "unban",
    description: "settings.commands.mod.unban",
    defaultPermission: permissionType.BanMembers,
  },
  {
    name: "purge",
    description: "settings.commands.mod.purge",
    defaultPermission: permissionType.ManageMessages,
  },
  {
    name: "slowmode",
    description: "settings.commands.mod.slowmode",
    defaultPermission: permissionType.ManageChannels,
  },
  {
    name: "note",
    description: "settings.commands.mod.note",
    defaultPermission: permissionType.ModerateMembers,
  },
  {
    name: "case",
    description: "settings.commands.mod.case",
    defaultPermission: permissionType.ModerateMembers,
  },
  {
    name: "cases",
    description: "settings.commands.mod.cases",
    defaultPermission: permissionType.ModerateMembers,
  },
  {
    name: "link",
    description: "settings.commands.mod.link",
    defaultPermission: permissionType.ModerateMembers,
  },
];

const commandList: {
  name: string;
  label: MessageKey;
  description: MessageKey;
  icon: IconName;
  defaultPermission: bigint | null;
  /** Commands of the category with settings of their own (the category has none then). */
  commands?: SingleCommand[];
}[] = [
  {
    name: "bot",
    label: "settings.commands.items.bot.label",
    description: "settings.commands.items.bot.description",
    icon: "gitnet",
    defaultPermission: null,
  },
  {
    name: "custom",
    label: "settings.commands.items.custom.label",
    description: "settings.commands.items.custom.description",
    icon: "palette",
    defaultPermission: permissionType.Administrator,
  },
  {
    name: "eco",
    label: "settings.commands.items.eco.label",
    description: "settings.commands.items.eco.description",
    icon: "money",
    defaultPermission: null,
  },
  {
    name: "mod",
    label: "settings.commands.items.mod.label",
    description: "settings.commands.items.mod.description",
    icon: "shield",
    defaultPermission: MODERATION_CATEGORY_DEFAULT,
    commands: moderationCommands,
  },
  {
    name: "setting",
    label: "settings.commands.items.setting.label",
    description: "settings.commands.items.setting.description",
    icon: "gear",
    defaultPermission: permissionType.Administrator,
  },
  {
    name: "user",
    label: "settings.commands.items.user.label",
    description: "settings.commands.items.user.description",
    icon: "user",
    defaultPermission: null,
  },
  {
    name: "util",
    label: "settings.commands.items.util.label",
    description: "settings.commands.items.util.description",
    icon: "command",
    defaultPermission: permissionType.Administrator,
  },
  {
    name: "ai",
    label: "settings.commands.items.ai.label",
    description: "settings.commands.items.ai.description",
    icon: "navAi",
    defaultPermission: null,
  },
  {
    name: "rp",
    label: "settings.commands.items.rp.label",
    description: "settings.commands.items.rp.description",
    icon: "bonfire",
    defaultPermission: null,
  },
];

const permissionLabelKeys: Record<string, MessageKey> = {
  [permissionType.Administrator.toString()]: "settings.commands.permissions.administrator",
  [permissionType.ManageGuild.toString()]: "settings.commands.permissions.manageGuild",
  [permissionType.ManageRoles.toString()]: "settings.commands.permissions.manageRoles",
  [permissionType.ManageChannels.toString()]: "settings.commands.permissions.manageChannels",
  [permissionType.KickMembers.toString()]: "settings.commands.permissions.kickMembers",
  [permissionType.BanMembers.toString()]: "settings.commands.permissions.banMembers",
  [permissionType.ManageMessages.toString()]: "settings.commands.permissions.manageMessages",
  [permissionType.ModerateMembers.toString()]: "settings.commands.permissions.moderateMembers",
};

const normalizePermission = (
  cmd: CommandPermission | undefined,
  name: string,
  defaultPerm: bigint | null,
): CommandPermission => {
  return {
    name: name,
    permission:
      cmd?.permission !== undefined
        ? cmd.permission === null
          ? null
          : BigInt(cmd.permission)
        : defaultPerm,
    roles: cmd?.roles || [],
  };
};

/**
 * Settings of one moderation command that has none of its own yet: the old settings of the whole
 * category carry over (roles always, the permission only when it was changed), as the bot does.
 */
const fromCategory = (
  category: CommandPermission | undefined,
  cmd: SingleCommand,
): CommandPermission => {
  if (!category) return normalizePermission(undefined, cmd.name, cmd.defaultPermission);
  const raw = category.permission;
  const value = raw === undefined || raw === null ? raw : BigInt(raw);
  const untouched =
    value === undefined ||
    value === MODERATION_CATEGORY_DEFAULT ||
    value === LEGACY_MODERATE_MEMBERS;
  return {
    name: cmd.name,
    permission: untouched ? cmd.defaultPermission : (value ?? null),
    roles: category.roles || [],
  };
};

const permissionLabel = (permission: bigint | null) =>
  permission === null ? null : (permissionLabelKeys[permission.toString()] ?? null);

export function CommandsFrom({
  guildId,
  permissions,
  guildRoles,
}: { guildId: string; permissions: Form; guildRoles: DiscordRole[] }) {
  const t = useT();
  const router = useRouter();
  const { addToast } = useToast();
  const { setIsDirty, setSaveAction, setCancelAction } = useUnsavedChanges();

  const initialData = useMemo(() => {
    const data: Form = {};
    // Commands set up elsewhere (the /permissions command in Discord) are kept as they are
    for (const [name, entry] of Object.entries(permissions ?? {})) {
      if (name !== MODERATION_CATEGORY && entry) data[name] = entry;
    }
    commandList.forEach((cmd) => {
      if (cmd.commands) {
        for (const single of cmd.commands) {
          data[single.name] = permissions?.[single.name]
            ? normalizePermission(permissions[single.name], single.name, single.defaultPermission)
            : fromCategory(permissions?.[cmd.name], single);
        }
        return;
      }
      data[cmd.name] = normalizePermission(
        permissions?.[cmd.name],
        cmd.name,
        cmd.defaultPermission,
      );
    });
    return data;
  }, [permissions]);

  const [perms, setPerms] = useState<Form>(initialData);
  const [baseline, setBaseline] = useState<Form>(initialData);

  const isDirty = useMemo(
    () =>
      JSON.stringify(perms, (k, v) => (typeof v === "bigint" ? v.toString() : v)) !==
      JSON.stringify(baseline, (k, v) => (typeof v === "bigint" ? v.toString() : v)),
    [perms, baseline],
  );

  useEffect(() => {
    setIsDirty(isDirty);
  }, [isDirty, setIsDirty]);

  const handleSave = useCallback(async () => {
    const fd = new FormData();

    const serialized = JSON.stringify(perms, (key, value) =>
      typeof value === "bigint" ? value.toString() : value,
    );

    fd.set("permissions", serialized);

    const result = await updateCommandPermissions(guildId, fd);
    if (!result) {
      addToast({ variant: "danger", message: t("settings.shared.noResponse") });
      return;
    }
    if (result.ok) {
      setBaseline(perms);
      addToast({ message: t("settings.commands.saved"), variant: "success" });
      if (result.warning) addToast({ message: result.warning, variant: "danger" });
      router.refresh();
    } else {
      addToast({ message: result.error || t("settings.commands.saveFailed"), variant: "danger" });
    }
  }, [guildId, perms, router, addToast, t]);

  const handleCancel = useCallback(() => setPerms(baseline), [baseline]);

  useEffect(() => {
    setSaveAction(handleSave);
    setCancelAction(handleCancel);
    return () => {
      setSaveAction(null);
      setCancelAction(null);
    };
  }, [handleSave, handleCancel, setSaveAction, setCancelAction]);

  const updateCmd = (name: string, patch: Partial<CommandPermission>) => {
    setPerms((prev) => ({
      ...prev,
      [name]: { ...prev[name], ...patch },
    }));
  };

  const roleOptions = useMemo(
    () =>
      guildRoles.map((r) => ({
        label: <RolePill roleColor={r.color} label={r.name} />,
        value: r.id,
      })),
    [guildRoles],
  );

  const permissionOptions = useMemo(
    () => [
      { label: t("settings.commands.defaultNone"), value: "null" },
      ...defaultPermissions.map((p) => {
        const key = permissionLabelKeys[p.bigint.toString()];
        return {
          label: key ? t(key) : p.name,
          value: p.bigint.toString(),
        };
      }),
    ],
    [t],
  );

  const renderMeta = (name: string) => {
    const cmd = perms[name];
    const allowed = cmd.roles.filter((r) => r.type === "allow").length;
    const denied = cmd.roles.filter((r) => r.type === "deny").length;
    const label = permissionLabel(cmd.permission);

    return (
      <>
        <Tag size="s" tone="neutral" prefixIcon="shield">
          {cmd.permission === null
            ? t("settings.commands.defaultNone")
            : label
              ? t(label)
              : cmd.permission.toString()}
        </Tag>
        {allowed > 0 && (
          <Tag size="s" tone="success">
            {t("settings.commands.allowedCount", { count: allowed })}
          </Tag>
        )}
        {denied > 0 && (
          <Tag size="s" tone="danger">
            {t("settings.commands.deniedCount", { count: denied })}
          </Tag>
        )}
      </>
    );
  };

  const renderFields = (name: string) => {
    const cmd = perms[name];
    const allowedIds = cmd.roles.filter((r) => r.type === "allow").map((r) => r.id);
    const deniedIds = cmd.roles.filter((r) => r.type === "deny").map((r) => r.id);

    return (
      <Grid
        fillWidth
        gap="16"
        className={styles.fields}
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))" }}
      >
        <Select
          label={t("settings.commands.requiredPermission")}
          id={`${name}-perm`}
          options={permissionOptions}
          value={cmd.permission?.toString() || "null"}
          onValueChange={(val) =>
            updateCmd(name, { permission: val === "null" ? null : BigInt(String(val)) })
          }
        />

        <RoleSelect
          label={t("settings.commands.whitelist")}
          id={`${name}-allow`}
          multiple
          options={roleOptions}
          selectedRole={allowedIds}
          setSelectedRole={(ids) => {
            const others = cmd.roles.filter((r) => r.type !== "allow");
            const updated = [
              ...others,
              ...(ids as string[]).map((id) => ({ id, type: "allow" as const })),
            ];
            updateCmd(name, { roles: updated });
          }}
        />

        <RoleSelect
          label={t("settings.commands.blacklist")}
          id={`${name}-deny`}
          multiple
          options={roleOptions}
          selectedRole={deniedIds}
          setSelectedRole={(ids) => {
            const others = cmd.roles.filter((r) => r.type !== "deny");
            const updated = [
              ...others,
              ...(ids as string[]).map((id) => ({ id, type: "deny" as const })),
            ];
            updateCmd(name, { roles: updated });
          }}
        />
      </Grid>
    );
  };

  const renderCommandTitle = (label: string, name: string) => (
    <Row center gap={"8"} wrap>
      <Text textVariant="body-strong-m">{label}</Text>
      <Text textVariant="body-default-s" onBackground={"brand-weak"}>
        /{name}
      </Text>
    </Row>
  );

  const renderCategory = (cmd: (typeof commandList)[number]) => {
    const label = t(cmd.label);
    const description = t(cmd.description);

    if (!cmd.commands) {
      return (
        <CommandAccordion
          key={cmd.name}
          iconName={cmd.icon}
          meta={renderMeta(cmd.name)}
          title={renderCommandTitle(label, cmd.name)}
          subline={description}
          fillWidth
        >
          <Column gap="16" paddingBottom="12">
            <Line />
            {renderFields(cmd.name)}
          </Column>
        </CommandAccordion>
      );
    }

    const changed = cmd.commands.filter((single) => {
      const entry = perms[single.name];
      return entry.permission !== single.defaultPermission || entry.roles.length > 0;
    }).length;

    return (
      <CommandAccordion
        key={cmd.name}
        iconName={cmd.icon}
        meta={
          <>
            <Tag size="s" tone="neutral" prefixIcon="command">
              {t("settings.commands.commandCount", { count: cmd.commands.length })}
            </Tag>
            {changed > 0 && (
              <Tag size="s" tone="brand">
                {t("settings.commands.changedCount", { count: changed })}
              </Tag>
            )}
          </>
        }
        title={<Text textVariant="body-strong-m">{label}</Text>}
        subline={description}
        fillWidth
      >
        <Column gap="12" paddingBottom="12">
          <Line />
          <Text textVariant="body-default-s" onBackground="neutral-weak">
            {t("settings.commands.perCommandHint")}
          </Text>
          {cmd.commands.map((single) => (
            <CommandAccordion
              key={single.name}
              iconName={cmd.icon}
              meta={renderMeta(single.name)}
              title={
                <Text textVariant="body-strong-m" onBackground="brand-weak">
                  /{single.name}
                </Text>
              }
              subline={t(single.description)}
              fillWidth
            >
              <Column gap="16" paddingBottom="12">
                <Line />
                {renderFields(single.name)}
              </Column>
            </CommandAccordion>
          ))}
        </Column>
      </CommandAccordion>
    );
  };

  return (
    <Grid fillWidth className={styles.grid} style={{ minWidth: 0 }}>
      {commandList.map((cmd, idx) => (
        <RevealFx
          key={cmd.name}
          delay={Math.min(60 * idx, 400)}
          translateY={-0.5}
          fillWidth
          style={{ minWidth: 0 }}
        >
          {renderCategory(cmd)}
        </RevealFx>
      ))}
    </Grid>
  );
}
