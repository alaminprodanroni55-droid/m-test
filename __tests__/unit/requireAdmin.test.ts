// __tests__/unit/requireAdmin.test.ts
// Verifies the shared admin guard: an unauthenticated or non-admin session is
// rejected with 401 before any handler logic runs, while admins pass through.

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    }),
  },
}));

jest.mock("next-auth", () => ({
  getServerSession: jest.fn(),
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {},
}));

// lib/auth (pulled in through requireAdmin) now imports the rate limiter,
// whose Upstash dependency ships ESM that jsdom Jest cannot parse. The
// login throttle itself is covered by the rateLimit unit tests.
jest.mock("@/lib/rate-limit", () => ({
  rateLimitByIdentifier: jest.fn().mockResolvedValue({
    success: true,
    limit: 10,
    remaining: 9,
    reset: new Date(0),
  }),
}));

jest.mock("next-auth/providers/credentials", () => ({
  __esModule: true,
  default: (config: Record<string, unknown>) => ({ type: "credentials", ...config }),
}));

jest.mock("next-auth/providers/google", () => ({
  __esModule: true,
  default: () => ({ id: "google", type: "oauth" }),
}));

jest.mock("@auth/prisma-adapter", () => ({
  PrismaAdapter: () => ({}),
}));

import { getServerSession } from "next-auth";
import { requireAdmin } from "@/lib/api/requireAdmin";

const getServerSessionMock = getServerSession as jest.Mock;

function sessionWith(role: string | null) {
  return {
    user: role === null ? null : { id: "u1", role },
  };
}

describe("requireAdmin", () => {
  afterEach(() => {
    getServerSessionMock.mockReset();
  });

  it("rejects an unauthenticated request with 401", async () => {
    getServerSessionMock.mockResolvedValue(null);

    const response = await requireAdmin();

    expect(response).not.toBeNull();
    expect(response!.status).toBe(401);
    await expect(response!.json()).resolves.toMatchObject({ error: expect.any(String) });
  });

  it("rejects a non-admin session with 401", async () => {
    getServerSessionMock.mockResolvedValue(sessionWith("user"));

    const response = await requireAdmin();

    expect(response).not.toBeNull();
    expect(response!.status).toBe(401);
  });

  it("lets an admin through (returns null denial)", async () => {
    getServerSessionMock.mockResolvedValue(sessionWith("admin"));

    await expect(requireAdmin()).resolves.toBeNull();
  });
});
