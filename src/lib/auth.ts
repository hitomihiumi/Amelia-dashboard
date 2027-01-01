import DiscordProvider from "next-auth/providers/discord";
import { refreshDiscordAccessToken } from "@/lib/discord/oauth-refresh";
import type { NextAuthOptions, Session } from "next-auth";
import { isSiteAdmin } from "@/lib/admin/ids";

/**
 * The session as the browser may see it. The Discord token is for the server only: a script that
 * gets onto a page must not be able to read it and act on Discord as the visitor.
 */
export function publicSession(session: Session | null): Session | null {
  if (!session) return null;
  const { accessToken: _serverOnly, ...visible } = session;
  return visible;
}

/** For server code (`getServerSession`). Never send its session to the browser as it is. */
export const authOptions: NextAuthOptions = {
  pages: {
    signIn: "/login",
  },
  providers: [
    DiscordProvider({
      clientId: process.env.DISCORD_CLIENT_ID!,
      clientSecret: process.env.DISCORD_CLIENT_SECRET!,
      // Discord adds `iss` (RFC 9207) to the redirect back to the site. openid-client checks it
      // against the provider's issuer and fails with "issuer must be configured on the issuer"
      // when none is set. Matches `issuer` in https://discord.com/.well-known/openid-configuration.
      issuer: "https://discord.com",
      // next-auth gives the token exchange only 3.5 s by default; a slow answer from Discord
      // then ends the login with `error=OAuthCallback`.
      httpOptions: { timeout: 15000 },
      authorization: {
        url: "https://discord.com/api/oauth2/authorize",
        params: {
          scope: "identify email guilds",
        },
      },
      profile(profile) {
        const avatarDecoration = profile.avatar_decoration_data?.asset
          ? `https://cdn.discordapp.com/avatar-decoration-presets/${profile.avatar_decoration_data.asset}.png`
          : null;

        return {
          id: profile.id,
          name: profile.global_name || profile.username,
          email: profile.email,
          username: profile.username as string,
          image: profile.avatar
            ? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png`
            : null,
          avatarDecoration,
        };
      },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async jwt({ token, account, user }) {
      if (user) {
        token.avatarDecoration = (user as any).avatarDecoration;
        token.username = (user as any).username;
      }

      if (account) {
        const now = Math.floor(Date.now() / 1000);
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.expiresAt =
          account.expires_at ??
          now + (typeof account.expires_in === "number" ? account.expires_in : 604800);
        delete token.error;
        return token;
      }

      if (!token.refreshToken) {
        return token;
      }

      const now = Math.floor(Date.now() / 1000);
      const expiresAt = token.expiresAt as number | undefined;
      const refreshMarginSec = 300;
      const shouldRefresh = expiresAt === undefined || now >= expiresAt - refreshMarginSec;

      if (!shouldRefresh) {
        return token;
      }

      try {
        const refreshed = await refreshDiscordAccessToken(token.refreshToken);
        token.accessToken = refreshed.access_token;
        if (refreshed.refresh_token) {
          token.refreshToken = refreshed.refresh_token;
        }
        token.expiresAt = now + refreshed.expires_in;
        delete token.error;
      } catch {
        token.error = "RefreshAccessTokenError";
      }

      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken;
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.avatarDecoration = token.avatarDecoration as string | null;
        // The @handle, next to `name` (the display name). Missing in sessions from before it was stored.
        session.user.username = token.username as string | undefined;
        // Lets the header show the admin panel shortcut. The panel itself re-checks on the server.
        session.user.isAdmin = isSiteAdmin(token.sub);
      }
      if (token.error === "RefreshAccessTokenError") {
        session.error = "RefreshAccessTokenError";
      } else {
        session.error = undefined;
      }
      return session;
    },
  },
};
