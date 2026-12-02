import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

import { clearInvalidAuthUrlEnv } from "@/lib/auth-env";
import { prisma } from "@/lib/prisma";
import { LoginSchema } from "@/lib/validations";

clearInvalidAuthUrlEnv();

const googleClientId = process.env.GOOGLE_CLIENT_ID ?? process.env.AUTH_GOOGLE_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET ?? process.env.AUTH_GOOGLE_SECRET;

/** Google sign-in shows only once its keys are set in Vercel. */
export const googleEnabled = Boolean(googleClientId) && Boolean(googleClientSecret);

const AUTH_LOG_HANDLE = "__auth-log";

/**
 * Keeps the last 20 sign-in errors (type and message only, no secrets or
 * personal data) in a hidden collection, so failed sign-ins can be diagnosed
 * without access to the hosting logs.
 */
async function recordAuthError(error: Error) {
  try {
    const cause = (error as Error & { cause?: unknown }).cause;
    const causeText =
      cause instanceof Error ? `${cause.name}: ${cause.message}` : cause ? JSON.stringify(cause).slice(0, 300) : null;
    const entry = {
      at: new Date().toISOString(),
      type: (error as Error & { type?: string }).type ?? error.name,
      message: error.message.slice(0, 300),
      cause: causeText?.slice(0, 300) ?? null,
    };
    const row = await prisma.collection.findUnique({ where: { handle: AUTH_LOG_HANDLE } });
    const list = row?.description ? (JSON.parse(row.description) as unknown[]) : [];
    const next = JSON.stringify([entry, ...list].slice(0, 20));
    await prisma.collection.upsert({
      where: { handle: AUTH_LOG_HANDLE },
      create: { handle: AUTH_LOG_HANDLE, name: "Sign-in errors (internal)", description: next, isActive: false, sortOrder: 9999 },
      update: { description: next, isActive: false },
    });
  } catch {
    /* never let logging break sign-in */
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  logger: {
    error(error) {
      console.error("[auth]", error);
      void recordAuthError(error);
    },
  },
  adapter: PrismaAdapter(prisma),
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    ...(googleEnabled
      ? [
          Google({
            clientId: googleClientId!,
            clientSecret: googleClientSecret!,
            // Google confirms the email address, so a customer who first signed up with
            // email and password can also use Google with the same address.
            allowDangerousEmailAccountLinking: true,
            // Our users table has first/last name (no single "name" column).
            profile(profile) {
              return {
                id: profile.sub,
                email: profile.email,
                firstName: profile.given_name ?? profile.name?.split(" ")[0] ?? null,
                lastName: profile.family_name ?? null,
                image: profile.picture ?? null,
                emailVerified: profile.email_verified ? new Date() : null,
              };
            },
          }),
        ]
      : []),
    Credentials({
      async authorize(credentials) {
        const parsed = LoginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
        });
        if (!user?.passwordHash || user.suspended) return null;

        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          isAdmin: user.role === "ADMIN",
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      return !(user as { suspended?: boolean }).suspended;
    },
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/") && !url.startsWith("//")) {
        return `${baseUrl}${url}`;
      }
      try {
        return new URL(url).origin === new URL(baseUrl).origin ? url : baseUrl;
      } catch {
        return baseUrl;
      }
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.firstName = user.firstName;
        // Email sign-in passes isAdmin; Google sign-in passes the database user (with role).
        token.isAdmin = user.isAdmin ?? (user as { role?: string }).role === "ADMIN";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.firstName = token.firstName as string | null | undefined;
        session.user.isAdmin = Boolean(token.isAdmin);
      }
      return session;
    },
  },
});
