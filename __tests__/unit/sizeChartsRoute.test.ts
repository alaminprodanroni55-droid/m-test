// __tests__/unit/sizeChartsRoute.test.ts
// Verifies the size charts API guards: admin-only mutations, validation
// limits, and that POST/PATCH responses include instructions so the admin
// list stays correct without a reload.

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

jest.mock("@/lib/prisma", () => ({
  prisma: {
    sizeChartTemplate: {
      findMany: jest.fn(),
      createMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

jest.mock("@/lib/seedData", () => ({
  PRESET_SIZE_CHARTS: [],
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";

import { POST, PATCH, DELETE } from "@/app/api/size-charts/route";

const getServerSessionMock = getServerSession as jest.Mock;
const prismaMock = prisma as unknown as {
  sizeChartTemplate: {
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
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
});

describe("POST /api/size-charts", () => {
  it("rejects non-admin sessions with 401", async () => {
    getServerSessionMock.mockResolvedValue({ user: { role: "customer" } });

    const res = await POST(jsonRequest({ name: "Men Shirts", headers: ["Size"], rows: [] }));
    expect(res.status).toBe(401);
    expect(prismaMock.sizeChartTemplate.create).not.toHaveBeenCalled();
  });

  it("creates a chart and returns instructions in the response", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    prismaMock.sizeChartTemplate.create.mockResolvedValue({
      id: "sc1",
      name: "Men Shirts",
      headers: ["Size", "Chest"],
      rows: [{ Size: "M", Chest: "38 in" }],
      guideImage: null,
      instructions: "Measure flat.",
    });

    const res = await POST(
      jsonRequest({ name: "Men Shirts", headers: ["Size", "Chest"], rows: [{ Size: "M", Chest: "38 in" }], instructions: "Measure flat." })
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.instructions).toBe("Measure flat.");
    expect(prismaMock.sizeChartTemplate.create).toHaveBeenCalledTimes(1);
  });

  it("rejects more than 60 rows with 400", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    const rows = Array.from({ length: 61 }, (_, i) => ({ Size: `S${i}` }));

    const res = await POST(jsonRequest({ name: "Huge", headers: ["Size"], rows }));
    expect(res.status).toBe(400);
    expect(prismaMock.sizeChartTemplate.create).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/size-charts", () => {
  it("applies a valid partial patch and returns instructions", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    prismaMock.sizeChartTemplate.update.mockResolvedValue({
      id: "sc1",
      name: "Men Shirts",
      headers: ["Size"],
      rows: [{ Size: "M" }],
      guideImage: null,
      instructions: "Updated note.",
    });

    const res = await PATCH(jsonRequest({ id: "sc1", instructions: "Updated note." }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.instructions).toBe("Updated note.");
    expect(prismaMock.sizeChartTemplate.update).toHaveBeenCalledTimes(1);
  });
});

describe("DELETE /api/size-charts", () => {
  it("rejects a delete without an id", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    const request = { url: "http://localhost/api/size-charts" } as unknown as Request;

    const res = await DELETE(request);
    expect(res.status).toBe(400);
    expect(prismaMock.sizeChartTemplate.delete).not.toHaveBeenCalled();
  });

  it("deletes a chart for admins", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    prismaMock.sizeChartTemplate.delete.mockResolvedValue({});
    const request = { url: "http://localhost/api/size-charts?id=sc1" } as unknown as Request;

    const res = await DELETE(request);
    expect(res.status).toBe(200);
    expect(prismaMock.sizeChartTemplate.delete).toHaveBeenCalledWith({ where: { id: "sc1" } });
  });
});
