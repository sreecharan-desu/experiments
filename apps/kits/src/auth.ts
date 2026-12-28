import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import Email from "next-auth/providers/email";
import NeonAdapter from "@auth/neon-adapter";
import { sendMagicLinkEmail } from "@/lib/mail";
import { ensureDatabaseReady } from "@/lib/db";
import { getNeonAuthPool } from "@/lib/neon-auth-pool";

function mailFrom() {
  return process.env.EMAIL_FROM ?? process.env.SES_FROM_EMAIL ?? "no-reply@localhost";
}

function buildProviders() {
  const providers = [];

  if (process.env.GITHUB_ID && process.env.GITHUB_SECRET) {
    providers.push(
      GitHub({
        clientId: process.env.GITHUB_ID,
        clientSecret: process.env.GITHUB_SECRET,
        allowDangerousEmailAccountLinking: true,
      })
    );
  }

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    providers.push(
      Google({
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        allowDangerousEmailAccountLinking: true,
      })
    );
  }

  providers.push(
    Email({
      from: mailFrom(),
      // Satisfies Auth.js nodemailer check; real send uses SES via sendMagicLinkEmail.
      server: { jsonTransport: true },
      sendVerificationRequest: async ({ identifier, url }) => {
        const sent = await sendMagicLinkEmail(identifier, url);
        if (!sent) {
          throw new Error("Could not send sign-in email. Check mail configuration.");
        }
      },
    })
  );

  return providers;
}

export const { handlers, auth, signIn, signOut } = NextAuth(() => {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required for authentication");
  }

  const pool = getNeonAuthPool(process.env.DATABASE_URL);

  return {
    adapter: NeonAdapter(pool),
    trustHost: true,
    secret: process.env.AUTH_SECRET,
    pages: {
      signIn: "/login",
      verifyRequest: "/login/verify",
      error: "/login/error",
    },
    providers: buildProviders(),
    callbacks: {
      session({ session, user }) {
        if (session.user) {
          if (user?.id != null) session.user.id = String(user.id);
          if (user?.name) session.user.name = user.name;
          if (user?.email) session.user.email = user.email;
          if (user?.image) session.user.image = user.image;
        }
        return session;
      },
    },
    logger: {
      error(error) {
        console.error("[auth]", error);
      },
    },
  };
});

export async function ensureAuthReady() {
  await ensureDatabaseReady();
}
