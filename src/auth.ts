import NextAuth, { DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { db } from "@/db";
import { users, sessions, accounts } from "@/db/schema";
import { eq } from "drizzle-orm";
import argon2 from "argon2";

// Extend session and user types
declare module "next-auth" {
  interface User {
    id?: string;
    username?: string;
    role?: string;
    banned?: boolean;
    bio?: string | null;
  }
  interface Session {
    user: {
      id: string;
      username: string;
      role: string;
      banned: boolean;
      bio?: string | null;
    } & Omit<DefaultSession["user"], "email">;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users as any,
    accountsTable: accounts as any,
    sessionsTable: sessions as any,
  }),
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  providers: [
    Credentials({
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          return null;
        }

        const usernameStr = credentials.username as string;
        const passwordStr = credentials.password as string;

        const user = await db.query.users.findFirst({
          where: eq(users.username, usernameStr),
        });

        if (!user || !user.passwordHash) {
          return null;
        }

        if (user.banned) {
          throw new Error("Your account has been banned");
        }

        const isPasswordValid = await argon2.verify(
          user.passwordHash,
          passwordStr
        );

        if (!isPasswordValid) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          username: user.username,
          role: user.role,
          banned: user.banned,
          bio: user.bio,
        };
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user, account }) {
      if (account?.provider === "credentials" && user?.id) {
        const sessionToken = crypto.randomUUID();
        const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

        // Insert session into database
        await db.insert(sessions).values({
          sessionToken,
          userId: user.id,
          expires,
        });

        token.sessionId = sessionToken;
      }
      return token;
    },
    async session({ session, token }) {
      if (!token?.sub) return session;

      let userId = token.sub;

      // If we are using a custom DB session (Credentials provider)
      if (token.sessionId) {
        const dbSession = await db.query.sessions.findFirst({
          where: eq(sessions.sessionToken, token.sessionId as string),
        });

        if (!dbSession || dbSession.expires < new Date()) {
          return { ...session, user: null as any };
        }
        userId = dbSession.userId;
      }

      const freshUser = await db.query.users.findFirst({
        where: eq(users.id, userId),
      });

      if (!freshUser || freshUser.banned) {
        if (token.sessionId) {
          // Revoke session if user is banned or deleted
          await db.delete(sessions).where(eq(sessions.sessionToken, token.sessionId as string));
        }
        return {
          ...session,
          user: null as any,
        };
      }

      session.user = {
        ...session.user,
        id: freshUser.id,
        username: freshUser.username,
        role: freshUser.role,
        banned: freshUser.banned,
        bio: freshUser.bio,
      };

      return session;
    },
  },
});
