// lib/error-handler.ts
// Provides a centralized error handling utility for API routes.
// Standardizes error responses for Zod validation failures, Prisma
// database errors (duplicate keys, record not found), and generic
// server errors. Logs errors for debugging and returns appropriate
// HTTP status codes.

import { NextResponse } from "next/server";
import { ZodError } from "zod";

interface PrismaErrorLike {
  code?: string;
  message?: string;
}

export function handleApiError(error: unknown, contextName: string) {
  // Log the error details for server-side debugging.
  console.error(`🚨 [API Exception - ${contextName}]:`, error);

  // Handles Zod validation errors with a 400 Bad Request response.
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed. Please verify your input data.",
        details: error.format(),
      },
      { status: 400 }
    );
  }

  const prismaError = error as PrismaErrorLike;

  // Handles Prisma unique constraint violations with a 409 Conflict.
  if (prismaError?.code === "P2002") {
    return NextResponse.json(
      { error: "A record with this unique identifier already exists." },
      { status: 409 }
    );
  }

  // Handles Prisma "record not found" errors with a 404 Not Found.
  if (prismaError?.code === "P2025") {
    return NextResponse.json(
      { error: "The requested resource was not found in the database." },
      { status: 404 }
    );
  }

  const errorMessage = error instanceof Error 
    ? error.message 
    : (typeof error === "object" && error !== null && "message" in error 
        ? String((error as { message: unknown }).message) 
        : `An error occurred while processing ${contextName} request.`);

  // Fallback to a generic 500 Internal Server Error for unhandled exceptions.
  return NextResponse.json(
    { error: errorMessage },
    { status: 500 }
  );
}
