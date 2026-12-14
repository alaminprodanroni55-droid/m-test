// __tests__/unit/settingsPatchLimits.test.ts
// Verifies the Page Manager size caps on /api/admin/settings PATCH: an
// oversized *PageConfig JSON blob is rejected with 400 and never reaches
// Prisma, while a normal-sized payload passes through to the upsert.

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

jest.mock("@/lib/api/requireAdmin", () => ({
  requireAdmin: jest.fn(async () => null),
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

import { prisma } from "@/lib/prisma";
import { PATCH } from "@/app/api/admin/settings/route";

const prismaMock = prisma as unknown as {
  storeSetting: { upsert: jest.Mock };
};

function patchRequest(body: unknown) {
  return { json: async () => body } as unknown as Request;
}

beforeEach(() => {
  jest.clearAllMocks();
  prismaMock.storeSetting.upsert.mockResolvedValue({ id: "store-config-default" });
});

describe("PATCH /api/admin/settings page config size caps", () => {
  it("rejects an oversized aboutPageConfig with 400 and skips the upsert", async () => {
    const huge = JSON.stringify({ rootsP1: "x".repeat(70 * 1024) });

    const res = await PATCH(patchRequest({ aboutPageConfig: huge }));

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(JSON.stringify(body)).toContain("too large");
    expect(prismaMock.storeSetting.upsert).not.toHaveBeenCalled();
  });

  it("rejects an oversized privacyPageConfig with 400", async () => {
    const huge = JSON.stringify({
      sections: [{ title: "s", body: "y".repeat(70 * 1024) }],
    });

    const res = await PATCH(patchRequest({ privacyPageConfig: huge }));

    expect(res.status).toBe(400);
    expect(prismaMock.storeSetting.upsert).not.toHaveBeenCalled();
  });

  it("accepts a normal-sized page config and reaches the upsert", async () => {
    const res = await PATCH(
      patchRequest({ aboutPageConfig: JSON.stringify({ storyTitle: "Our Story" }) })
    );

    expect(res.status).toBe(200);
    expect(prismaMock.storeSetting.upsert).toHaveBeenCalled();
  });
});
