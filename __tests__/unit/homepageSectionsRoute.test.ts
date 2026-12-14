// __tests__/unit/homepageSectionsRoute.test.ts
// Verifies the homepage sections API guards: admin-only access, server-side
// sanitization of the persisted layout, default merging for missing sections,
// and validation failures on malformed payloads.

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
  revalidatePath: jest.fn(),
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
      upsert: jest.fn(),
    },
  },
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_HOMEPAGE_SECTIONS } from "@/lib/constants";

import { GET, PATCH } from "@/app/api/admin/homepage-sections/route";

const getServerSessionMock = getServerSession as jest.Mock;
const prismaMock = prisma as unknown as {
  storeSetting: {
    findUnique: jest.Mock;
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
});

describe("GET /api/admin/homepage-sections", () => {
  it("returns 401 for non-admin sessions", async () => {
    getServerSessionMock.mockResolvedValue({ user: { role: "customer" } });

    const res = await GET();
    expect(res.status).toBe(401);
    expect(prismaMock.storeSetting.findUnique).not.toHaveBeenCalled();
  });

  it("sanitizes the stored layout and merges missing default sections", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      id: "store-config-default",
      homepageLayout: JSON.stringify([
        { id: "newsletter", label: "VIP Circle Newsletter", enabled: false },
        { id: "ghost_section", label: "Ghost", enabled: true },
        { id: "hero_slider", label: "Hero", enabled: true },
      ]),
    });

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.map((s: { id: string }) => s.id).slice(0, 2)).toEqual(["newsletter", "hero_slider"]);
    expect(body.find((s: { id: string }) => s.id === "ghost_section")).toBeUndefined();
    expect(body).toHaveLength(DEFAULT_HOMEPAGE_SECTIONS.length);
  });

  it("returns the default layout when no setting exists", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue(null);

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual(DEFAULT_HOMEPAGE_SECTIONS);
  });

  it("returns the default layout for a corrupted stored layout", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      id: "store-config-default",
      homepageLayout: { not: "an array" },
    });

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual(DEFAULT_HOMEPAGE_SECTIONS);
  });
});

describe("PATCH /api/admin/homepage-sections", () => {
  it("returns 401 for non-admin sessions", async () => {
    getServerSessionMock.mockResolvedValue({ user: { role: "customer" } });

    const res = await PATCH(jsonRequest([{ id: "hero_slider", label: "Hero", enabled: true }]));
    expect(res.status).toBe(401);
    expect(prismaMock.storeSetting.upsert).not.toHaveBeenCalled();
  });

  it("sanitizes the payload before upserting", async () => {
    prismaMock.storeSetting.upsert.mockResolvedValue({
      id: "store-config-default",
      homepageLayout: [],
    });

    await PATCH(
      jsonRequest([
        { id: "hero_slider", label: "Hero", enabled: true },
        { id: "hero_slider", label: "Duplicate", enabled: false },
        { id: "unknown", label: "Ghost", enabled: true },
      ])
    );

    const args = prismaMock.storeSetting.upsert.mock.calls[0][0];
    const stored = args.update.homepageLayout;
    expect(stored.filter((s: { id: string }) => s.id === "hero_slider")).toHaveLength(1);
    expect(stored.find((s: { id: string }) => s.id === "unknown")).toBeUndefined();
    expect(stored).toHaveLength(DEFAULT_HOMEPAGE_SECTIONS.length);
  });

  it("returns 400 for malformed payloads", async () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    const res = await PATCH(jsonRequest([{ id: "hero_slider", label: "", enabled: true }]));

    expect(res.status).toBe(400);
    expect(prismaMock.storeSetting.upsert).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it("returns 400 for arrays exceeding the size cap", async () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    const oversized = Array.from({ length: 65 }, (_, i) => ({
      id: "hero_slider",
      label: `Hero ${i}`,
      enabled: true,
    }));

    const res = await PATCH(jsonRequest(oversized));

    expect(res.status).toBe(400);
    consoleSpy.mockRestore();
  });

  it("revalidates the homepage cache after saving", async () => {
    const { revalidateTag, revalidatePath } = await import("next/cache");
    prismaMock.storeSetting.upsert.mockResolvedValue({
      id: "store-config-default",
      homepageLayout: DEFAULT_HOMEPAGE_SECTIONS,
    });

    await PATCH(jsonRequest(DEFAULT_HOMEPAGE_SECTIONS));

    expect(revalidateTag).toHaveBeenCalledWith("settings");
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("returns 500 when the database write fails", async () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.storeSetting.upsert.mockRejectedValue(new Error("db down"));

    const res = await PATCH(jsonRequest(DEFAULT_HOMEPAGE_SECTIONS));

    expect(res.status).toBe(500);
    consoleSpy.mockRestore();
  });
});
