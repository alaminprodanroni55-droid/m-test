// __tests__/unit/shippingZonesRoute.test.ts
// Verifies the shipping zones API guards: admin-only mutations, trimmed
// region names, and the min/max delivery-day cross validation on both
// create and update paths.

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
    shippingZone: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

jest.mock("@/lib/demoData", () => ({
  DEMO_SHIPPING_ZONES: [],
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";

import { GET, POST, PATCH, DELETE } from "@/app/api/shipping-zones/route";

const getServerSessionMock = getServerSession as jest.Mock;
const prismaMock = prisma as unknown as {
  shippingZone: {
    findMany: jest.Mock;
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

describe("GET /api/shipping-zones", () => {
  it("returns stored zones for authenticated or public reads", async () => {
    const zones = [{ id: "zone-1", regionName: "Dhaka", taxRate: 5, shippingCharge: 10 }];
    prismaMock.shippingZone.findMany.mockResolvedValue(zones);

    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(zones);
  });
});

describe("POST /api/shipping-zones", () => {
  it("rejects non-admin sessions with 401", async () => {
    getServerSessionMock.mockResolvedValue({ user: { role: "customer" } });

    const res = await POST(jsonRequest({ regionName: "Dhaka", taxRate: 5, shippingCharge: 10 }));
    expect(res.status).toBe(401);
    expect(prismaMock.shippingZone.create).not.toHaveBeenCalled();
  });

  it("rejects deliveryDaysMax below deliveryDaysMin with 400", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());

    const res = await POST(
      jsonRequest({ regionName: "Dhaka", taxRate: 5, shippingCharge: 10, deliveryDaysMin: 10, deliveryDaysMax: 2 })
    );
    expect(res.status).toBe(400);
    expect(prismaMock.shippingZone.create).not.toHaveBeenCalled();
  });

  it("rejects whitespace-only region names with 400", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());

    const res = await POST(jsonRequest({ regionName: "   ", taxRate: 5, shippingCharge: 10 }));
    expect(res.status).toBe(400);
    expect(prismaMock.shippingZone.create).not.toHaveBeenCalled();
  });

  it("creates a zone for an admin payload", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    prismaMock.shippingZone.create.mockResolvedValue({
      id: "zone-2",
      regionName: "Dhaka",
      taxRate: 5,
      shippingCharge: 10,
      deliveryDaysMin: 2,
      deliveryDaysMax: 3,
    });

    const res = await POST(jsonRequest({ regionName: "  Dhaka  ", taxRate: 5, shippingCharge: 10 }));
    expect(res.status).toBe(200);
    expect(prismaMock.shippingZone.create).toHaveBeenCalledWith({
      data: { regionName: "Dhaka", taxRate: 5, shippingCharge: 10, deliveryDaysMin: 2, deliveryDaysMax: 3 },
    });
  });
});

describe("PATCH /api/shipping-zones", () => {
  it("rejects a patch that sets deliveryDaysMax below deliveryDaysMin", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());

    const res = await PATCH(jsonRequest({ id: "zone-1", deliveryDaysMin: 10, deliveryDaysMax: 2 }));
    expect(res.status).toBe(400);
    expect(prismaMock.shippingZone.update).not.toHaveBeenCalled();
  });

  it("applies a valid partial patch", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    prismaMock.shippingZone.update.mockResolvedValue({
      id: "zone-1",
      regionName: "Dhaka",
      taxRate: 7.5,
      shippingCharge: 10,
      deliveryDaysMin: 2,
      deliveryDaysMax: 3,
    });

    const res = await PATCH(jsonRequest({ id: "zone-1", taxRate: 7.5 }));
    expect(res.status).toBe(200);
    expect(prismaMock.shippingZone.update).toHaveBeenCalledWith({
      where: { id: "zone-1" },
      data: { taxRate: 7.5 },
    });
  });
});

describe("DELETE /api/shipping-zones", () => {
  it("blocks deletion of the default zone", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    const request = { url: "http://localhost/api/shipping-zones?id=zone-default" } as unknown as Request;

    const res = await DELETE(request);
    expect(res.status).toBe(400);
    expect(prismaMock.shippingZone.delete).not.toHaveBeenCalled();
  });

  it("deletes a regular zone for admins", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    prismaMock.shippingZone.delete.mockResolvedValue({});
    const request = { url: "http://localhost/api/shipping-zones?id=zone-2" } as unknown as Request;

    const res = await DELETE(request);
    expect(res.status).toBe(200);
    expect(prismaMock.shippingZone.delete).toHaveBeenCalledWith({ where: { id: "zone-2" } });
  });
});
