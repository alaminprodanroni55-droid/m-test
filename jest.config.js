// jest.config.js
const nextJest = require("next/jest");

const createJestConfig = nextJest({
  dir: "./",
});

const customJestConfig = {
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
  },
  testEnvironment: "jest-environment-jsdom",
  testPathIgnorePatterns: ["<rootDir>/.next/", "<rootDir>/node_modules/", "<rootDir>/e2e/", "<rootDir>/dist/"],
  // Coverage is gated on the unit-testable shared logic surface. Server-only
  // integrations (DB/Stripe/Supabase/auth) are covered by the Playwright e2e
  // suite in CI instead of jsdom, so they are excluded from this gate.
  collectCoverageFrom: [
    "lib/**/*.{js,jsx,ts,tsx}",
    "context/**/*.{js,jsx,ts,tsx}",
    "!**/*.d.ts",
    "!**/node_modules/**",
    "!dist/**",
    "!lib/server-only-*/**",
    "!lib/**/_app*",
    "!lib/**/_document*",
  ],
  coveragePathIgnorePatterns: [
    // Server-only modules: import runtime clients (Prisma, Stripe, Supabase,
    // NextAuth) that cannot execute inside a jsdom unit environment.
    "lib/analytics.ts",
    "lib/auth.ts",
    "lib/cachedData.ts",
    "lib/crypto.ts",
    "lib/error-handler.ts",
    "lib/notifications.ts",
    "lib/password.ts",
    "lib/prisma.ts",
    "lib/searchEngine.ts",
    "lib/server-i18n.ts",
    "lib/stripe.ts",
    "lib/stripeSettlement.ts",
    "lib/supabase.ts",
  ],
  coverageReporters: ["text", "text-summary", "lcov", "json-summary"],
  // Enforced CI/CD coverage gate over the scoped surface above.
  coverageThreshold: {
    global: {
      branches: 45,
      functions: 40,
      lines: 52,
      statements: 50,
    },
  },
};

module.exports = createJestConfig(customJestConfig);
