// __tests__/unit/uiStringsRoute.test.ts
// Covers the UI Strings admin route: admin-only access, language validation,
// the serializable read-merge-write transaction with retry on serialization
// conflicts, 503s for database failures, and override clearing via nulls.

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

jest.mock("@/lib/auth", () => ({
  authOptions: {},
}));

jest.mock("next/cache", () => ({
  revalidateTag: jest.fn(),
}));

jest.mock("@/lib/error-handler", () => ({
  handleApiError: jest.fn(() => ({
    status: 500,
    json: async () => ({ error: "UI strings API failed" }),
  })),
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: jest.fn(),
    storeSetting: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { GET, PATCH } from "@/app/api/admin/ui-strings/route";

const mockedSession = getServerSession as jest.Mock;
const transactionMock = prisma.$transaction as unknown as jest.Mock;
const storeSettingFindUnique = prisma.storeSetting.findUnique as unknown as jest.Mock;

const adminSession = { user: { role: "admin" } };

function makeRequest(body: unknown, method = "PATCH") {
  return {
    url: "http://localhost/api/admin/ui-strings",
    method,
    json: async () => body,
  } as unknown as Request;
}

const settingsRow = {
  uiStringOverrides: { bn: { "home.heroKicker": "সেভ করা ওভাররাইড" } },
  languageConfig: { customLanguages: [{ code: "fr", label: "French", dir: "ltr" }] },
};

beforeEach(() => {
  jest.clearAllMocks();
  transactionMock.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) =>
    callback({
      storeSetting: {
        findUnique: storeSettingFindUnique,
        update: prisma.storeSetting.update,
      },
    })
  );
  storeSettingFindUnique.mockResolvedValue(settingsRow);
  (prisma.storeSetting.update as unknown as jest.Mock).mockImplementation(
    async (args: { data: { uiStringOverrides: unknown } }) => ({
      uiStringOverrides: args.data.uiStringOverrides,
    })
  );
});

describe("UI strings route", () => {
  describe("GET", () => {
    it("rejects non-admin sessions", async () => {
      mockedSession.mockResolvedValue({ user: { role: "customer" } });

      const res = await GET();

      expect(res.status).toBe(401);
      expect(storeSettingFindUnique).not.toHaveBeenCalled();
    });

    it("returns the flattened dictionary plus parsed overrides", async () => {
      mockedSession.mockResolvedValue(adminSession);

      const res = await GET();
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(typeof data.strings).toBe("object");
      expect(Object.keys(data.strings).length).toBeGreaterThan(0);
      expect(data.overrides.bn["home.heroKicker"]).toBe("সেভ করা ওভাররাইড");
    });
  });

  describe("PATCH", () => {
    it("rejects non-admin sessions", async () => {
      mockedSession.mockResolvedValue(null);

      const res = await PATCH(makeRequest({ language: "bn", entries: { "a.b": "x" } }));

      expect(res.status).toBe(401);
      expect(transactionMock).not.toHaveBeenCalled();
    });

    it("rejects an unknown language", async () => {
      mockedSession.mockResolvedValue(adminSession);

      const res = await PATCH(makeRequest({ language: "xx", entries: { "a.b": "x" } }));

      expect(res.status).toBe(400);
      expect(prisma.storeSetting.update).not.toHaveBeenCalled();
    });

    it("accepts a registered custom language", async () => {
      mockedSession.mockResolvedValue(adminSession);

      const res = await PATCH(makeRequest({ language: "fr", entries: { "a.b": "Bonjour" } }));

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.overrides.fr["a.b"]).toBe("Bonjour");
    });

    it("merges entries into the stored overrides", async () => {
      mockedSession.mockResolvedValue(adminSession);

      const res = await PATCH(
        makeRequest({ language: "bn", entries: { "cart.title": "ব্যাগ" } })
      );

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.overrides.bn["home.heroKicker"]).toBe("সেভ করা ওভাররাইড");
      expect(data.overrides.bn["cart.title"]).toBe("ব্যাগ");
    });

    it("clears an override with a null entry", async () => {
      mockedSession.mockResolvedValue(adminSession);

      const res = await PATCH(
        makeRequest({ language: "bn", entries: { "home.heroKicker": null } })
      );

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.overrides.bn).toBeUndefined();
    });

    it("returns 404 when the store settings row is missing", async () => {
      mockedSession.mockResolvedValue(adminSession);
      storeSettingFindUnique.mockResolvedValue(null);

      const res = await PATCH(makeRequest({ language: "bn", entries: { "a.b": "x" } }));

      expect(res.status).toBe(404);
      expect(prisma.storeSetting.update).not.toHaveBeenCalled();
    });

    it("retries and succeeds after a serialization conflict", async () => {
      mockedSession.mockResolvedValue(adminSession);
      transactionMock
        .mockImplementationOnce(async () => {
          throw Object.assign(new Error("conflict"), { code: "P2034" });
        })
        .mockImplementationOnce(async (callback: (tx: unknown) => Promise<unknown>) =>
          callback({
            storeSetting: {
              findUnique: storeSettingFindUnique,
              update: prisma.storeSetting.update,
            },
          })
        );

      const res = await PATCH(makeRequest({ language: "bn", entries: { "a.b": "x" } }));

      expect(res.status).toBe(200);
      expect(transactionMock).toHaveBeenCalledTimes(2);
    });

    it("returns 503 when serialization conflicts exhaust the retries", async () => {
      mockedSession.mockResolvedValue(adminSession);
      transactionMock.mockImplementation(async () => {
        throw Object.assign(new Error("conflict"), { code: "P2034" });
      });

      const res = await PATCH(makeRequest({ language: "bn", entries: { "a.b": "x" } }));

      expect(res.status).toBe(503);
      expect(transactionMock).toHaveBeenCalledTimes(3);
    });

    it("returns 503 when the database is unavailable", async () => {
      mockedSession.mockResolvedValue(adminSession);
      transactionMock.mockImplementation(async () => {
        throw Object.assign(new Error("no db"), { name: "PrismaClientInitializationError" });
      });

      const res = await PATCH(makeRequest({ language: "bn", entries: { "a.b": "x" } }));

      expect(res.status).toBe(503);
    });
  });
});
