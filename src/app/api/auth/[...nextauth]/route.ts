import { authOptions, publicSession } from "@/lib/auth";
import NextAuth, { type NextAuthOptions } from "next-auth";

/** `/api/auth/session` answers the browser, so it leaves the Discord token out. */
const browserOptions: NextAuthOptions = {
  ...authOptions,
  callbacks: {
    ...authOptions.callbacks,
    async session(params) {
      const session = (await authOptions.callbacks?.session?.(params)) ?? params.session;
      return publicSession(session as typeof params.session) ?? params.session;
    },
  },
};

const handler = NextAuth(browserOptions);
export { handler as GET, handler as POST };
