// __tests__/unit/seedRoute.test.ts
// Covers the destructive demo-reseed endpoint end to end (with mocked Prisma):
// the status probe, the production guard, the explicit-confirmation gate, the
// transaction-scoped advisory lock that serializes concurrent reseeds, and the
// demo dataset that must stay internally consistent (review/question/size-chart
// foreign keys all pointing at seeded rows).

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
  revalidatePath: jest.fn(),
}));

jest.mock("@/lib/error-handler", () => ({
  handleApiError: jest.fn(() => ({
    status: 500,
    json: async () => ({ error: "Seed Demo Content failed" }),
  })),
}));

const txMock = {
  $queryRaw: jest.fn(),
  answer: { deleteMany: jest.fn(), create: jest.fn() },
  question: { deleteMany: jest.fn(), create: jest.fn() },
  review: { deleteMany: jest.fn(), create: jest.fn() },
  product: { deleteMany: jest.fn(), create: jest.fn() },
  blogPost: { deleteMany: jest.fn(), createMany: jest.fn() },
  sizeChartTemplate: { deleteMany: jest.fn(), createMany: jest.fn() },
  storeOutlet: { deleteMany: jest.fn(), createMany: jest.fn() },
  shippingZone: { deleteMany: jest.fn(), createMany: jest.fn() },
};

jest.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: jest.fn(async (callback: (tx: typeof txMock) => Promise<void>) =>
      callback(txMock)
    ),
  },
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { DEMO_PRODUCTS, DEMO_REVIEWS, DEMO_QUESTIONS } from "@/lib/demoData";

import { GET as seedGet, POST as seedPost } from "@/app/api/admin/seed/route";

const getServerSessionMock = getServerSession as jest.Mock;
const transactionMock = prisma.$transaction as jest.Mock;

function adminSession() {
  return { user: { id: "admin-1", email: "admin@test.com", role: "admin" } };
}

function jsonRequest(body: unknown) {
  return { json: async () => body } as unknown as Request;
}

function setProductionEnv(value: boolean) {
  const env = process.env as Record<string, string | undefined>;
  const previous = env["NODE_ENV"];
  env["NODE_ENV"] = value ? "production" : "test";
  return () => {
    env["NODE_ENV"] = previous;
  };
}

describe("demo reseed endpoint", () => {
  beforeEach(() => {
    getServerSessionMock.mockReset().mockResolvedValue(adminSession());
    transactionMock.mockClear();
    for (const model of Object.values(txMock)) {
      if (typeof model !== "object") continue;
      for (const op of Object.values(model as Record<string, jest.Mock>)) {
        op.mockReset().mockResolvedValue({});
      }
    }
    txMock.product.create.mockResolvedValue({});
    txMock.question.create.mockImplementation(async (args: { data: { content: string } }) => ({
      id: `q-${args.data.content.length}`,
    }));
  });

  describe("GET status probe", () => {
    it("reports reseeding as enabled outside production", async () => {
      const res = await seedGet();

      expect(res.status).toBe(200);
      await expect(res.json()).resolves.toEqual({ enabled: true });
    });

    it("reports reseeding as disabled in production without the override flag", async () => {
      const restore = setProductionEnv(true);
      try {
        const res = await seedGet();

        expect(res.status).toBe(200);
        await expect(res.json()).resolves.toEqual({ enabled: false });
      } finally {
        restore();
      }
    });

    it("reports reseeding as enabled in production with ALLOW_DEMO_RESEED=true", async () => {
      const restore = setProductionEnv(true);
      process.env.ALLOW_DEMO_RESEED = "true";
      try {
        const res = await seedGet();

        expect(res.status).toBe(200);
        await expect(res.json()).resolves.toEqual({ enabled: true });
      } finally {
        restore();
        delete process.env.ALLOW_DEMO_RESEED;
      }
    });
  });

  describe("POST guards", () => {
    it("rejects a reseed without the confirmation flag with 400", async () => {
      const res = await seedPost(jsonRequest({}));

      expect(res.status).toBe(400);
      expect(transactionMock).not.toHaveBeenCalled();
    });

    it("rejects a reseed in production without ALLOW_DEMO_RESEED with 403", async () => {
      const restore = setProductionEnv(true);
      try {
        const res = await seedPost(jsonRequest({ confirm: true }));

        expect(res.status).toBe(403);
        expect(transactionMock).not.toHaveBeenCalled();
      } finally {
        restore();
      }
    });

    it("rejects an anonymous caller with 401", async () => {
      getServerSessionMock.mockResolvedValueOnce(null);

      const res = await seedPost(jsonRequest({ confirm: true }));

      expect(res.status).toBe(401);
      expect(transactionMock).not.toHaveBeenCalled();
    });
  });

  describe("POST happy path", () => {
    it("takes the advisory lock first and wipes the demo tables inside the transaction", async () => {
      const callOrder: string[] = [];
      txMock.$queryRaw.mockImplementation(async () => {
        callOrder.push("lock");
        return [];
      });
      for (const [name, model] of Object.entries(txMock)) {
        if (name === "$queryRaw") continue;
        for (const [op, fn] of Object.entries(model as Record<string, jest.Mock>)) {
          fn.mockImplementation(async () => {
            callOrder.push(`${name}.${op}`);
            return {};
          });
        }
      }

      const res = await seedPost(jsonRequest({ confirm: true }));

      expect(res.status).toBe(200);
      expect(callOrder[0]).toBe("lock");

      // The seed loop is far slower than Prisma's 5s default transaction
      // timeout — the options must always raise it or the seed aborts
      // mid-flight with "Transaction not found".
      expect(transactionMock).toHaveBeenCalledWith(
        expect.any(Function),
        expect.objectContaining({ timeout: 180_000 })
      );

      // pg_advisory_xact_lock returns void, which Prisma's $queryRaw cannot
      // deserialize — the query must keep the ::text cast.
      const lockSql = txMock.$queryRaw.mock.calls[0][0].join("${}");
      expect(lockSql).toContain("pg_advisory_xact_lock");
      expect(lockSql).toContain("::text");

      expect(callOrder).toContain("answer.deleteMany");
      expect(callOrder.indexOf("answer.deleteMany")).toBeLessThan(
        callOrder.indexOf("question.deleteMany")
      );
      expect(callOrder.indexOf("question.deleteMany")).toBeLessThan(
        callOrder.indexOf("review.deleteMany")
      );
      expect(callOrder.indexOf("review.deleteMany")).toBeLessThan(
        callOrder.indexOf("product.deleteMany")
      );

      const payload = await res.json();
      expect(payload.success).toBe(true);
      expect(payload.message).toContain(`${DEMO_PRODUCTS.length} luxury masterpieces`);
    });

    it("seeds every demo product", async () => {
      const res = await seedPost(jsonRequest({ confirm: true }));

      expect(res.status).toBe(200);
      expect(txMock.product.create).toHaveBeenCalledTimes(DEMO_PRODUCTS.length);
      expect(txMock.review.create).toHaveBeenCalledTimes(DEMO_REVIEWS.length);
      expect(txMock.question.create).toHaveBeenCalledTimes(DEMO_QUESTIONS.length);
    });
  });

  describe("demo dataset integrity", () => {
    it("references only demo product ids in reviews and questions", () => {
      const productIds = new Set(DEMO_PRODUCTS.map((p: { id: number }) => p.id));

      for (const review of DEMO_REVIEWS as Array<{ productId: number }>) {
        expect(productIds.has(review.productId)).toBe(true);
      }
      for (const question of DEMO_QUESTIONS as Array<{ productId: number }>) {
        expect(productIds.has(question.productId)).toBe(true);
      }
    });

    it("keeps demo product ids unique", () => {
      const ids = DEMO_PRODUCTS.map((p: { id: number }) => p.id);

      expect(new Set(ids).size).toBe(ids.length);
    });
  });
});
