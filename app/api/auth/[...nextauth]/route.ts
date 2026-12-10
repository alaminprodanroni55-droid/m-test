// app/api/auth/[...nextauth]/route.ts
// This route handler configures NextAuth.js authentication for the application.
// Unlike a static handler, it resolves the NextAuth options per request so the
// Google OAuth provider picks up credentials saved from the admin panel
// (database values first, environment variables as fallback) without a
// redeploy. Session reads elsewhere keep using the static authOptions from
// lib/auth, which is sufficient for JWT session decoding.

import NextAuth from "next-auth";
import { getAuthOptions } from "@/lib/auth";

async function handler(request: Request, context: { params: Promise<{ nextauth: string[] }> }) {
  const options = await getAuthOptions();
  return NextAuth(options)(request, context);
}

export { handler as GET, handler as POST };
