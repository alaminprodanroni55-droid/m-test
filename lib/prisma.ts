// lib/prisma.ts
// Initializes and exports a singleton PrismaClient instance for database
// access. Configures logging to show queries only in development and
// errors in all environments. Supports hot-reloading in development.

import { PrismaClient } from "@prisma/client";

// Global cache to prevent multiple PrismaClient instances during development.
const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    // Logs queries and warnings in development, but only errors in production
    // to reduce noise and improve performance.
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

// In development, store the instance globally to reuse across hot-reloads.
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
