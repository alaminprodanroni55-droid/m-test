// scripts/create-admin.ts
/**
 * Standalone Admin Account Generator Script
 * Creates or updates the administrator credentials securely without logging plaintext secrets.
 *
 * SECURITY (FIXED): This script no longer ships a default email/password. It now
 * REQUIRES both ADMIN_EMAIL and ADMIN_PASSWORD to be set in the environment and
 * will fail fast if they are missing or the password is too weak. This prevents
 * a predictable admin account (e.g. admin@maison.com / Admin123456!) from ever
 * being created, whether by accident in production or by a reviewer/buyer who
 * skips the setup step.
 */

import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/password";

const prisma = new PrismaClient();

const MIN_PASSWORD_LENGTH = 8;

async function main() {
  const rawEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const rawPassword = process.env.ADMIN_PASSWORD?.trim();

  // Fail fast: no email, no admin account. No silent fallback.
  if (!rawEmail) {
    throw new Error(
      "❌ ADMIN_EMAIL is not set. Add ADMIN_EMAIL to your .env file before running `npm run create-admin`."
    );
  }

  // Fail fast: no password, or a password that's obviously too weak.
  if (!rawPassword || rawPassword.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `❌ ADMIN_PASSWORD is missing or shorter than ${MIN_PASSWORD_LENGTH} characters. ` +
        "Add a strong ADMIN_PASSWORD to your .env file before running `npm run create-admin`."
    );
  }

  const email = rawEmail;
  const password = rawPassword;

  const hashedPassword = await hashPassword(password);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash: hashedPassword,
      role: "admin",
      status: "Active",
    },
    create: {
      email,
      name: "Atelier Administrator",
      passwordHash: hashedPassword,
      role: "admin",
      balance: 500.0,
      status: "Active",
    },
  });

  console.log(`✅ Administrator account prepared successfully for: ${admin.email}`);
  console.log("🔒 Password: (as configured in your .env — never logged in plaintext)");
}

main()
  .catch((error) => {
    console.error("❌ Error initializing administrator account:", error.message || error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
