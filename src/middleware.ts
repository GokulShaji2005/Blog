import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getToken } from "next-auth/jwt";

export async function middleware(req: NextRequest) {
  const cookieName = process.env.NODE_ENV === "production" ? "__Secure-authjs.session-token" : "authjs.session-token";
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
    cookieName: cookieName,
    salt: cookieName
  });

  let isLoggedIn = false;
  let role: string | undefined = undefined;

  if (token) {
    if (token.sessionId) {
      const sessionRecord = await db.query.sessions.findFirst({
        where: eq(sessions.sessionToken, token.sessionId as string),
        with: { user: true },
      });

      if (sessionRecord && sessionRecord.expires > new Date()) {
        isLoggedIn = true;
        role = sessionRecord.user.role;
      }
    } else if (token.sub) {
      const userRecord = await db.query.users.findFirst({
        where: eq(users.id, token.sub),
      });

      if (userRecord && !userRecord.banned) {
        isLoggedIn = true;
        role = userRecord.role;
      }
    }
  }


  const { nextUrl } = req;
  const isApiAuthRoute = nextUrl.pathname.startsWith("/api/auth");

  const isAuthRoute =
    nextUrl.pathname === "/login" ||
    nextUrl.pathname === "/signup" ||
    nextUrl.pathname.startsWith("/verify");

  if (isApiAuthRoute) {
    return;
  }

  if (isAuthRoute) {
    if (isLoggedIn) {
      return NextResponse.redirect(new URL("/", nextUrl));
    }
    return;
  }

  // Route protection rules:
  // Full post detail pages (e.g., `/posts/[slug]`), "My Posts" dashboard, profiles, and admin pages are gated.
  const isGated =
    nextUrl.pathname.startsWith("/posts/") ||
    nextUrl.pathname.startsWith("/my-posts") ||
    nextUrl.pathname.startsWith("/profile") ||
    nextUrl.pathname.startsWith("/admin");

  if (!isLoggedIn && isGated) {
    let callbackUrl = nextUrl.pathname;
    if (nextUrl.search) {
      callbackUrl += nextUrl.search;
    }
    const encodedCallbackUrl = encodeURIComponent(callbackUrl);
    return NextResponse.redirect(
      new URL(`/login?callbackUrl=${encodedCallbackUrl}`, nextUrl)
    );
  }

  // Admin-only route guard
  if (nextUrl.pathname.startsWith("/admin")) {
    if (role !== "admin") {
      return NextResponse.redirect(new URL("/", nextUrl));
    }
  }
}

export const config = {
  // Run middleware on all paths except static files, Next.js internal paths, etc.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|next.svg|vercel.svg).*)"],
};
