// middleware.ts
import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export default withAuth(
  async function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    // ─── 1. Admin Route Protection ──────────────────────────
    if (path.startsWith("/admin") || path.startsWith("/api/admin")) {
      if (!token) {
        const loginUrl = new URL("/account", req.url);
        loginUrl.searchParams.set("callbackUrl", req.nextUrl.pathname);
        return NextResponse.redirect(loginUrl);
      }

      if (token.role !== "admin") {
        return NextResponse.redirect(new URL("/", req.url));
      }
    }

    // ─── 2. Rate Limiting (Fail-Closed on Unexpected Errors) ───
    // rateLimit() internally falls back to an in-memory limiter if
    // Upstash Redis is unreachable, so it should not throw under normal
    // conditions. If it still throws here, something is seriously wrong —
    // we fail closed (block the request) instead of silently bypassing
    // rate limiting.
    try {
      if (
        path === "/api/auth/callback/credentials" ||
        path === "/api/auth/callback/demo" ||
        path === "/api/auth/register"
      ) {
        const result = await rateLimit(req, "login");
        const response = rateLimitResponse(result);
        if (response) return response;
      }

      if (path === "/api/orders" && req.method === "POST") {
        const result = await rateLimit(req, "checkout");
        const response = rateLimitResponse(result);
        if (response) return response;
      }
    } catch (e) {
      console.error("Unexpected rate-limit middleware error:", e);
      return NextResponse.json(
        { error: "Service temporarily unavailable. Please try again shortly." },
        { status: 503 }
      );
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const path = req.nextUrl.pathname;
        if (path.startsWith("/admin") || path.startsWith("/api/admin")) {
          // A password change revokes the session: the jwt callback marks the
          // token and the persisted claim reaches the middleware here.
          return !!token && !token.sessionRevoked;
        }
        return true;
      },
    },
  }
);

// ─── Matcher ──────────────────────────────────────────────────
export const config = {
  matcher: [
    "/admin/:path*",
    "/api/admin/:path*",
    "/api/auth/callback/credentials",
    "/api/auth/callback/demo",
    "/api/auth/register",
    "/api/orders/:path*",
  ],
};
