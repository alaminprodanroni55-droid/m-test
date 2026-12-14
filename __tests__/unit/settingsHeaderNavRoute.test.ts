// __tests__/unit/settingsHeaderNavRoute.test.ts
// Verifies that the settings API sanitizes the headerNavConfig field before
// persisting it: unsafe hrefs and malformed entries are dropped, non-array
// payloads are cleared, and valid nav arrays are stored link-by-link clean.

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    }),
  },
}));

jest.mock("next/cache", () => ({
  revalidateTag: jest.fn(),
}));

jest.mock("next-auth", () => ({
  getServerSession: jest.fn(),
}));

jest.mock("@/lib/auth", () => ({
  authOptions: {},
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    storeSetting: {
      findUnique: jest.fn(),
      create: jest.fn(),
      upsert: jest.fn(),
    },
  },
}));

import { getServerSession } from "next-auth";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

import { PATCH } from "@/app/api/admin/settings/route";

const getServerSessionMock = getServerSession as jest.Mock;
const prismaMock = prisma as unknown as {
  storeSetting: {
    findUnique: jest.Mock;
    create: jest.Mock;
    upsert: jest.Mock;
  };
};

function adminSession() {
  return { user: { id: "admin-1", email: "admin@test.com", role: "admin" } };
}

function jsonRequest(body: unknown) {
  return { json: async () => body } as unknown as Request;
}

beforeEach(() => {
  jest.clearAllMocks();
  getServerSessionMock.mockResolvedValue(adminSession());
  prismaMock.storeSetting.upsert.mockResolvedValue({ id: "store-config-default" });
});

describe("PATCH /api/admin/settings — headerNavConfig sanitization", () => {
  it("returns 401 for non-admin sessions", async () => {
    getServerSessionMock.mockResolvedValue({ user: { role: "customer" } });

    const res = await PATCH(jsonRequest({ headerNavConfig: "[]" }));
    expect(res.status).toBe(401);
    expect(prismaMock.storeSetting.upsert).not.toHaveBeenCalled();
  });

  it("drops unsafe hrefs and malformed entries before upserting", async () => {
    await PATCH(
      jsonRequest({
        headerNavConfig: JSON.stringify([
          { id: "nav-1", label: "Story", href: "/about", openInNewTab: false },
          { id: "nav-2", label: "Evil", href: "javascript:alert(1)" },
          { id: "nav-3", label: "", href: "/shop" },
          { id: "nav-4", label: "External", href: "https://example.com", openInNewTab: true },
        ]),
      })
    );

    const args = prismaMock.storeSetting.upsert.mock.calls[0][0];

    expect(args.update.headerNavConfig).toEqual([
      { id: "nav-1", label: "Story", href: "/about", openInNewTab: false },
      { id: "nav-4", label: "External", href: "https://example.com", openInNewTab: true },
    ]);
  });

  it("clears the field for non-array payloads", async () => {
    await PATCH(jsonRequest({ headerNavConfig: JSON.stringify({ not: "an array" }) }));

    const args = prismaMock.storeSetting.upsert.mock.calls[0][0];
    expect(args.update.headerNavConfig).toBe(Prisma.JsonNull);
  });

  it("clears the field for unparseable JSON strings", async () => {
    await PATCH(jsonRequest({ headerNavConfig: "{{{not json" }));

    const args = prismaMock.storeSetting.upsert.mock.calls[0][0];
    expect(args.update.headerNavConfig).toBe(Prisma.JsonNull);
  });

  it("stores a cleaned explicit empty array", async () => {
    await PATCH(jsonRequest({ headerNavConfig: "[]" }));

    const args = prismaMock.storeSetting.upsert.mock.calls[0][0];
    expect(args.update.headerNavConfig).toEqual([]);
  });
});
