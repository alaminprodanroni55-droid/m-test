// lib/api/requireAdmin.ts
// Shared defence-in-depth guard for every /api/admin route handler. The
// middleware already blocks non-admin traffic, but each handler re-checks the
// session and role independently so a middleware regression or a matcher gap
// can never expose a mutating admin endpoint.

import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

export async function requireAdmin(): Promise<NextResponse | null> {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json(
      { error: "Unauthorized. Admin credentials required." },
      { status: 401 }
    );
  }
  return null;
}
