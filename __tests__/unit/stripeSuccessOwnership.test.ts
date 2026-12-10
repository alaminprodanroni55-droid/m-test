// __tests__/unit/stripeSuccessOwnership.test.ts
// Verifies the Stripe success route's ownership binding: settlement from the
// success redirect may only be triggered by the payer signed in with the
// checkout email or by an admin; anonymous or mismatched callers are redirected
// without settling (the Stripe webhook covers guests).

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    }),
    redirect: (url: string) => ({ status: 307, url }),
  },
}));

jest.mock("next-auth", () => ({
  getServerSession: jest.fn(),
}));

jest.mock("@/lib/auth", () => ({
  authOptions: {},
}));

jest.mock("@/lib/stripe", () => ({
  getStripe: jest.fn(),
}));

jest.mock("@/lib/stripeSettlement", () => ({
  settleStripeOrder: jest.fn(),
}));

jest.mock("@/lib/error-handler", () => ({}));

import { getServerSession } from "next-auth";
import { getStripe } from "@/lib/stripe";
import { settleStripeOrder } from "@/lib/stripeSettlement";

import { GET as successGet } from "@/app/api/checkout/stripe/success/route";

const getServerSessionMock = getServerSession as jest.Mock;
const getStripeMock = getStripe as jest.Mock;
const settleStripeOrderMock = settleStripeOrder as jest.Mock;

function paidStripeSession(overrides: Record<string, unknown> = {}) {
  return {
    id: "cs_test_123",
    payment_status: "paid",
    status: "complete",
    customer_details: { email: "payer@test.com" },
    metadata: { email: "payer@test.com" },
    ...overrides,
  };
}

function successRequest(sessionId = "cs_test_123") {
  return {
    url: `http://localhost:3000/api/checkout/stripe/success?session_id=${sessionId}`,
  } as unknown as Request;
}

describe("stripe success ownership binding", () => {
  beforeEach(() => {
    getServerSessionMock.mockReset();
    getStripeMock
      .mockReset()
      .mockResolvedValue({
        checkout: { sessions: { retrieve: jest.fn().mockResolvedValue(paidStripeSession()) } },
      });
    settleStripeOrderMock.mockReset().mockResolvedValue({ id: "MS-1" });
  });

  it("does not settle for an anonymous caller", async () => {
    getServerSessionMock.mockResolvedValue(null);

    await successGet(successRequest());

    expect(settleStripeOrderMock).not.toHaveBeenCalled();
  });

  it("does not settle when the caller's email differs from the payer email", async () => {
    getServerSessionMock.mockResolvedValue({
      user: { id: "user-2", email: "someoneelse@test.com", role: "user" },
    });

    await successGet(successRequest());

    expect(settleStripeOrderMock).not.toHaveBeenCalled();
  });

  it("settles when the caller is signed in as the payer", async () => {
    getServerSessionMock.mockResolvedValue({
      user: { id: "user-1", email: "Payer@Test.com", role: "user" },
    });

    await successGet(successRequest());

    expect(settleStripeOrderMock).toHaveBeenCalledWith(
      expect.objectContaining({ id: "cs_test_123" })
    );
  });

  it("settles for an admin caller regardless of payer email", async () => {
    getServerSessionMock.mockResolvedValue({
      user: { id: "admin-1", email: "admin@test.com", role: "admin" },
    });

    await successGet(successRequest());

    expect(settleStripeOrderMock).toHaveBeenCalled();
  });

  it("never settles an unpaid session", async () => {
    getStripeMock.mockResolvedValue({
      checkout: {
        sessions: {
          retrieve: jest
            .fn()
            .mockResolvedValue(
              paidStripeSession({ payment_status: "unpaid", status: "open" })
            ),
        },
      },
    });
    getServerSessionMock.mockResolvedValue({
      user: { id: "user-1", email: "payer@test.com", role: "user" },
    });

    await successGet(successRequest());

    expect(settleStripeOrderMock).not.toHaveBeenCalled();
  });
});
