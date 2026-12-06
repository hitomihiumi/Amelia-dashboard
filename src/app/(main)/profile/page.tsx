import { Column, Feedback, Grid, Text } from "@once-ui-system/core";
import { Reveal } from "@/components/layout/Reveal";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { GuildStatsCard } from "@/components/profile/overview/GuildStatsCard";
import { ProfileHeader } from "@/components/profile/overview/ProfileHeader";
import { StatTiles } from "@/components/profile/overview/StatTiles";
import styles from "@/components/profile/Profile.module.scss";
import { getFormatters, getT } from "@/i18n/server";
import { authOptions } from "@/lib/auth";
import { type ProfileGuild, getProfileGuilds, summarize } from "@/lib/profile/data";
import { formatDuration } from "@/lib/profile/format";
import { LinkCard } from "@/components/profile/overview/LinkCard";
import { getStandingLevel } from "@/lib/antiScraper/public";

export default async function ProfileOverviewPage() {
  const t = await getT();
  const format = await getFormatters();
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/");

  const { user } = session;
  const units = {
    day: t("profile.overview.units.day"),
    hour: t("profile.overview.units.hour"),
    minute: t("profile.overview.units.minute"),
    second: t("profile.overview.units.second"),
  };

  let guilds: ProfileGuild[] = [];
  let loadError: "session" | "rateLimit" | "generic" | null = null;

  if (!session.accessToken || session.error === "RefreshAccessTokenError") {
    loadError = "session";
  } else {
    try {
      guilds = await getProfileGuilds(session.accessToken, user.id);
    } catch (e) {
      console.error("[Profile] Could not load the servers:", e);
      loadError =
        e instanceof Error && e.message === "discord_rate_limit" ? "rateLimit" : "generic";
    }
  }

  const totals = summarize(guilds);
  const standing = await getStandingLevel(user.id).catch(() => null);

  return (
    <>
      <Reveal index={1}>
        <ProfileHeader
          name={user.username || user.name || "User"}
          description={t("profile.overview.description")}
          avatar={user.image ? `${user.image}?size=256` : undefined}
          frame={user.avatarDecoration ? `${user.avatarDecoration}?size=96` : null}
        />
      </Reveal>

      {standing && (
        <Reveal index={2}>
          <LinkCard
            href="/profile/standing"
            icon="shield"
            title={t("scrapers.standing.card")}
            description={t("scrapers.standing.cardText")}
            note={t(`scrapers.levels.${standing}`)}
          />
        </Reveal>
      )}

      {loadError === "session" && (
        <Reveal index={3}>
          <Feedback
            tone="danger"
            title={t("settings.shared.sessionExpiredTitle")}
            description={t("settings.shared.sessionExpiredText")}
          />
        </Reveal>
      )}
      {(loadError === "rateLimit" || loadError === "generic") && (
        <Reveal index={3}>
          <Feedback
            tone="danger"
            title={t("profile.overview.errors.title")}
            description={t(
              loadError === "rateLimit"
                ? "profile.overview.errors.rateLimit"
                : "profile.overview.errors.generic",
            )}
          />
        </Reveal>
      )}

      {!loadError && (
        <>
          <Column gap="16" fillWidth>
            <Reveal index={3}>
              <Text
                textVariant="label-default-s"
                onBackground="neutral-weak"
                className={styles.eyebrow}
              >
                {t("profile.overview.total")}
              </Text>
            </Reveal>
            <StatTiles
              start={4}
              items={[
                {
                  icon: "navServers",
                  label: t("profile.overview.totals.servers"),
                  value: format.number(totals.servers),
                  hint: t("profile.overview.totals.serversHint"),
                },
                {
                  icon: "navLevels",
                  label: t("profile.overview.totals.level"),
                  value: format.number(totals.totalLevel),
                  hint: t("profile.overview.totals.levelHint", {
                    xp: format.number(totals.totalXp),
                  }),
                },
                {
                  icon: "actionMessage",
                  label: t("profile.overview.totals.messages"),
                  value: format.number(totals.messages),
                  hint: t("profile.overview.totals.messagesHint"),
                },
                {
                  icon: "navPrivate",
                  label: t("profile.overview.totals.voice"),
                  value: formatDuration(totals.voiceTime, units),
                  hint: t("profile.overview.totals.voiceHint"),
                },
              ]}
            />
          </Column>

          <Column gap="16" fillWidth>
            <Reveal index={4}>
              <Text
                textVariant="label-default-s"
                onBackground="neutral-weak"
                className={styles.eyebrow}
              >
                {t("profile.overview.byServer")}
              </Text>
            </Reveal>
            {guilds.length === 0 ? (
              <Reveal index={5} fill>
                <Column
                  gap="8"
                  padding="32"
                  radius="l"
                  border="neutral-alpha-medium"
                  background="surface"
                  horizontal="center"
                  fill
                >
                  <Text textVariant="body-strong-m">{t("profile.overview.servers.empty")}</Text>
                  <Text textVariant="body-default-s" onBackground="neutral-weak" align="center">
                    {t("profile.overview.servers.emptyHint")}
                  </Text>
                </Column>
              </Reveal>
            ) : (
              <Grid
                fillWidth
                gap="16"
                style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 420px), 1fr))" }}
              >
                {guilds.map((guild) => (
                  <Reveal index={5 + guilds.indexOf(guild)} key={guild.id} fill>
                    <GuildStatsCard guild={guild} t={t} format={format} units={units} />
                  </Reveal>
                ))}
              </Grid>
            )}
          </Column>
        </>
      )}
    </>
  );
}
