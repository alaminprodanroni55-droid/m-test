// app/api/auth/[...nextauth]/route.ts
// This route handler configures NextAuth.js authentication for the application.
// It imports the shared authOptions from lib/auth and delegates all authentication
// requests (GET and POST) to NextAuth. This file is the entry point for all
// authentication-related API calls, including login, registration, and session
// management via OAuth providers and credentials.

import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
