// Middleware: protects routes under /(app)/ — redirects unauthenticated
// users to /login. Runs at the edge before any page renders.

import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const { pathname } = req.nextUrl;

  // Routes that need auth
  const protectedRoutes = ["/dashboard", "/cards", "/loans", "/calendar", "/timeline", "/history", "/settings"];
  const isProtected = protectedRoutes.some((route) => pathname.startsWith(route));

  // Auth pages — redirect logged-in users away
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
  // Run on all routes except static assets and API
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
