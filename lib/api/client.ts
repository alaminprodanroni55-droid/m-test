// lib/api/client.ts
// Zod-typed fetch client for the storefront's API surface. Every call passes
// a Zod schema so responses are validated and fully typed at the boundary;
// failures surface as a single `ApiError` carrying the server's user-facing
// message and HTTP status.

import type { z } from "zod";
import { ZodError } from "zod";

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

const isErrorEnvelope = (body: unknown): body is { error: string; details?: unknown } =>
  typeof body === "object" && body !== null && typeof (body as { error?: unknown }).error === "string";

export async function apiFetch<S extends z.ZodTypeAny>(
  url: string,
  schema: S,
  init?: RequestInit
): Promise<z.infer<S>> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new ApiError("Network error. Please check your connection.", 0);
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    const message = isErrorEnvelope(body) ? body.error : `Request failed with status ${res.status}.`;
    throw new ApiError(message, res.status, isErrorEnvelope(body) ? body.details : undefined);
  }

  try {
    return schema.parse(body);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new ApiError("Received unexpected data from the server.", res.status, error.issues);
    }
    throw error;
  }
}

export function postJson<S extends z.ZodTypeAny>(
  url: string,
  schema: S,
  payload: unknown
): Promise<z.infer<S>> {
  return apiFetch(url, schema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}
