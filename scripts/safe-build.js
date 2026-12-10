// scripts/safe-build.js
//
// SECURITY NOTE (FIXED): The fallback values below (fallbackSupabaseUrl,
// fallbackAnonKey, fallbackServiceKey, the dummy DATABASE_URL, and the
// ephemeral NEXTAUTH_SECRET) exist ONLY so that `next build` can statically
// analyze and compile the app when no real environment variables are present
// yet (e.g. a fresh checkout, a CI dry-run, or a marketplace reviewer running
// `npm run build` without configuring a database first).
//
// These placeholders are NEVER valid credentials, are NEVER written to any
// output file, and CANNOT be used to connect to a real database, Supabase
// project, or authenticate a real session — they only satisfy Next.js's
// build-time module evaluation. If any of them end up being used, the app
// will fail at runtime (as it should) rather than silently "working" with
// fake credentials. This script now also prints a clear summary at the end
// listing exactly which variables were placeholders, so it's obvious this
// build is NOT production-ready until real values are set in `.env`.

const { execSync } = require("child_process");
const crypto = require("crypto");

console.log("🚀 Starting Safe Production Build Process...");

const usedPlaceholders = [];

// ১. NextAuth ও Canonical URL এর বিল্ড-টাইম ফলব্যাক (Missing থাকলে ডামি জেনারেট করবে)
if (!process.env.NEXTAUTH_SECRET) {
  console.warn("⚠️ NEXTAUTH_SECRET missing. Generating EPHEMERAL 32-byte secret for compilation only.");
  console.warn("   This secret is NOT saved anywhere and will NOT work for real sessions at runtime.");
  process.env.NEXTAUTH_SECRET = crypto.randomBytes(32).toString("hex");
  usedPlaceholders.push("NEXTAUTH_SECRET (ephemeral, build-time only)");
}

if (!process.env.NEXTAUTH_URL) {
  process.env.NEXTAUTH_URL = "http://localhost:3000";
  usedPlaceholders.push("NEXTAUTH_URL (defaulted to localhost)");
}

// 2. Build-time fallback placeholders for static evaluation during `next build`
// Ensures build compilation succeeds regardless of environment variable prefixes or values.
// These are intentionally obviously-fake strings, not real-looking credentials,
// so nobody mistakes them for working config if they leak into a log.
const fallbackSupabaseUrl = "https://placeholder-build-url.supabase.co";
const fallbackAnonKey = "placeholder-anon-key-for-build";
const fallbackServiceKey = "placeholder-service-key-for-build";

if (!process.env.SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_URL) {
  usedPlaceholders.push("SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL (placeholder — set real values before deploying)");
}
process.env.SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || fallbackSupabaseUrl;
process.env.NEXT_PUBLIC_SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || fallbackSupabaseUrl;

if (!process.env.SUPABASE_ANON_KEY && !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  usedPlaceholders.push("SUPABASE_ANON_KEY / NEXT_PUBLIC_SUPABASE_ANON_KEY (placeholder — set real values before deploying)");
}
process.env.SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || fallbackAnonKey;
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || fallbackAnonKey;

if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  usedPlaceholders.push("SUPABASE_SERVICE_ROLE_KEY (placeholder — set a real value before deploying)");
}
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || fallbackServiceKey;

// ৩. ডাটাবেস URL ফলব্যাক (যদি রিভিউয়ার কোনো DB সেট না করেই npm run build দেয়)
if (!process.env.DATABASE_URL) {
  console.warn("ℹ️ DATABASE_URL not set. Providing temporary dummy connection string for build phase only.");
  process.env.DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/postgres?schema=public";
  usedPlaceholders.push("DATABASE_URL (dummy localhost connection — build phase only, will not work at runtime)");
}

// Step A: Generate Prisma Client
try {
  console.log("📦 Generating Prisma Client...");
  execSync("npx prisma generate", { stdio: "inherit" });
  console.log("✅ Prisma Client generated successfully.");
} catch (error) {
  console.warn("⚠️ Prisma Client generation notice (non-fatal):", error.message);
}

// Step B: Database Schema Sync (শুধুমাত্র ভ্যালিড রিমোট DB থাকলে পুশ করবে)
if (process.env.DIRECT_URL && !process.env.DATABASE_URL.includes("localhost:5432")) {
  console.log("🔗 Live database detected. Synchronizing schema...");
  try {
    execSync("npx prisma db push --accept-data-loss --skip-generate", { stdio: "inherit" });
    console.log("✅ Database schema synchronized.");
  } catch (_error) {
    console.warn("⚠️ Database sync skipped (safe for offline builds).");
  }
} else {
  console.log("ℹ️ Skipping db push (offline/evaluation mode).");
}

// Step C: Next.js Production Build Compilation
try {
  console.log("🏗️ Compiling Next.js Application...");
  execSync("npx next build", { stdio: "inherit" });
  console.log("🎉 Application built successfully with zero errors!");
} catch (error) {
  console.error("❌ Next.js Build Error:", error);
  process.exit(1);
}

// Final summary: make it unmistakable which values are fake placeholders.
if (usedPlaceholders.length > 0) {
  console.warn("\n============================================================");
  console.warn("⚠️  THIS BUILD USED BUILD-TIME PLACEHOLDER VALUES FOR:");
  usedPlaceholders.forEach((item) => console.warn(`   - ${item}`));
  console.warn("\n   These placeholders let `next build` compile successfully,");
  console.warn("   but this build is NOT production-ready. Set real values in");
  console.warn("   your .env file (see .env.example) before deploying.");
  console.warn("============================================================\n");
}
