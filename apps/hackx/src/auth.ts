import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { logError, sanitizeEnv } from "@/lib/log";
import { isCurrentSession, revokeSession, setCurrentSession } from "@/lib/session-store";

const githubId = sanitizeEnv(process.env.AUTH_GITHUB_ID) || sanitizeEnv(process.env.GITHUB_CLIENT_ID);
const githubSecret = sanitizeEnv(process.env.AUTH_GITHUB_SECRET) || sanitizeEnv(process.env.GITHUB_CLIENT_SECRET);

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({ allowDangerousEmailAccountLinking: true }),
    ...(githubId && githubSecret
      ? [
          GitHub({
            clientId: githubId,
            clientSecret: githubSecret,
            allowDangerousEmailAccountLinking: true,
            authorization: { params: { scope: "read:user user:email" } },
          }),
        ]
      : []),
  ],
  trustHost: true,
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  callbacks: {
    async jwt({ token, trigger }) {
      if (trigger === "signIn" || trigger === "signUp") {
        if (!token.sub) return null;
        const sid = crypto.randomUUID();
        await setCurrentSession(token.sub, sid);
        token.sid = sid;
        return token;
      }
      if (!token.sub) return null;
      if (typeof token.sid !== "string") {
        const sid = crypto.randomUUID();
        try {
          await setCurrentSession(token.sub, sid);
          token.sid = sid;
        } catch (error) {
          logError("session.rotate", error);
          return null;
        }
        return token;
      }
      const ok = await isCurrentSession(token.sub, token.sid);
      return ok ? token : null;
    },
  },
  events: {
    async signOut(message) {
      if (!("token" in message) || !message.token) return;
      const token = message.token as { sub?: string; sid?: string };
      if (token.sub && typeof token.sid === "string") {
        await revokeSession(token.sub, token.sid);
      }
    },
  },
});
