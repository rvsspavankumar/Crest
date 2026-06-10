// Middleware: protects routes under /(app)/ — redirects unauthenticated
// users to /login. Runs at the edge before any page renders.
//
// Phase 2 note: /unlock is an authenticated route (you must be logged in
// to fetch your wrapped DEK), but it's NOT inside (app) — the "unlocked"
// state lives in browser memory, not the JWT. So if a user logs in and
// then refreshes the dashboard, they'll need to unlock again. This is
// the correct behavior for zero-knowledge — we can't persist the DEK.

import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const { pathname } = req.nextUrl;

  const protectedRoutes = [
    "/dashboard",
    "/cards",
    "/loans",
    "/calendar",
    "/timeline",
    "/history",
    "/settings",
    "/test-encryption",
    "/unlock",
  ];
  const isProtected = protectedRoutes.some((route) => pathname.startsWith(route));

  const authRoutes = ["/login", "/signup"];
  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));

  if (isProtected && !isLoggedIn) {
    const loginUrl = new URL("/login", req.nextUrl);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthRoute && isLoggedIn) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
