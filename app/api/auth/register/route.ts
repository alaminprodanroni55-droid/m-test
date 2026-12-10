// app/api/auth/register/route.ts
// This API endpoint handles new user registration. It validates the incoming
// request data, checks for existing accounts with the same email, hashes the
// password, and creates a new user record in the database. The registration
// also fetches the current store configuration to determine if wallet credits
// are enabled and applies the welcome bonus amount accordingly.

import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { z } from "zod";
import { handleApiError } from "@/lib/error-handler";

// Zod schema for validating registration input.
const RegisterSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().optional(),
});

interface StatsConfigParsed {
  enabled?: boolean;
  welcomeBonus?: number;
}

export async function POST(req: NextRequest) {
  try {
    const limited = rateLimitResponse(await rateLimit(req, "login"));
    if (limited) return limited;

    const body = await req.json();
    const validData = RegisterSchema.parse(body);
    const cleanEmail = validData.email.trim().toLowerCase();

    // Check if a user with this email already exists.
    const existingUser = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please log in." },
        { status: 409 }
      );
    }

    // Hash the password securely before storing it.
    const hashedPassword = await hashPassword(validData.password);

    // Default values for wallet and welcome bonus.
    let welcomeBonusAmount = 25.0;
    let isWalletActive = true;

    // Fetch the store configuration to read the wallet state and welcome bonus.
    try {
      const setting = await prisma.storeSetting.findUnique({
        where: { id: "store-config-default" },
      });
      if (setting?.statsConfig) {
        const parsed: StatsConfigParsed =
          typeof setting.statsConfig === "string"
            ? JSON.parse(setting.statsConfig)
            : (setting.statsConfig as unknown as StatsConfigParsed);

        isWalletActive = parsed.enabled !== false;
        welcomeBonusAmount = parsed.enabled ? Number(parsed.welcomeBonus ?? 25) : 0;
      }
    } catch (configError) {
      console.warn("[Register API] Failed to parse store statsConfig:", configError);
    }

    // Create the new user record with the wallet balance if enabled.
    const newUser = await prisma.user.create({
      data: {
        email: cleanEmail,
        name: validData.name || cleanEmail.split("@")[0],
        passwordHash: hashedPassword,
        balance: isWalletActive ? welcomeBonusAmount : 0,
        status: "Active",
        role: "user",
      },
    });

    // Return success response with the new user's ID.
    return NextResponse.json({
      success: true,
      message: "Account created successfully.",
      userId: newUser.id,
    });
  } catch (err: unknown) {
    return handleApiError(err, "User Registration");
  }
}
