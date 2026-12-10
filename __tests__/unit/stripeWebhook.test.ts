// __tests__/unit/stripeWebhook.test.ts
// Verifies the Stripe webhook handler contract: requests without a
// stripe-signature header are rejected, signature failures are rejected with
// 400, and a verified checkout.session.completed / async_payment_succeeded
// event is forwarded to the centralized settlement function (idempotency and
// the paid-status write live there, not in the route).

import { headers } from "next/headers";
import { getStripe } from "@/lib/stripe";
import { settleStripeOrder } from "@/lib/stripeSettlement";
import { POST } from "@/app/api/webhooks/stripe/route";

// The route module pulls in next/server, whose extensions require runtime
// globals (Request) that jsdom does not provide; the handler itself only
// touches request.text(), so a minimal json() stub is sufficient here.
jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      body,
      status: init?.status ?? 200,
    }),
  },
}));

jest.mock("next/headers", () => ({
  headers: jest.fn(),
}));

jest.mock("@/lib/stripe", () => ({
  getStripe: jest.fn(),
}));

jest.mock("@/lib/secure-settings", () => ({
  getPaymentGatewayConfig: jest.fn().mockResolvedValue({ stripeWebhookSecret: "whsec_test_placeholder" }),
}));

jest.mock("@/lib/stripeSettlement", () => ({
  settleStripeOrder: jest.fn(),
}));

const mockedHeaders = headers as unknown as jest.Mock;
const mockedGetStripe = getStripe as unknown as jest.Mock;
const mockedConstructEvent = jest.fn();
const mockedSettle = settleStripeOrder as unknown as jest.Mock;

function withSignatureStub(present: boolean): { get: (key: string) => string | null } {
  return { get: (key: string) => (present && key === "stripe-signature" ? "t=1,v1=sig" : null) };
}

function makeRequest(body: string): Request {
  return { text: async () => body } as unknown as Request;
}

const completedEvent = {
  id: "evt_test_1",
  type: "checkout.session.completed",
  data: { object: { id: "cs_test_1" } },
};

const asyncPaymentEvent = {
  id: "evt_test_2",
  type: "checkout.session.async_payment_succeeded",
  data: { object: { id: "cs_test_2" } },
};

beforeAll(() => {
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_placeholder";
});

beforeEach(() => {
  jest.clearAllMocks();
  mockedHeaders.mockResolvedValue(withSignatureStub(true));
  mockedGetStripe.mockResolvedValue({ webhooks: { constructEvent: mockedConstructEvent } });
});

describe("Stripe webhook handler", () => {
  it("rejects requests without a stripe-signature header", async () => {
    mockedHeaders.mockResolvedValue(withSignatureStub(false));

    const response = await POST(makeRequest("{}"));
    expect(response.status).toBe(400);
    expect(mockedConstructEvent).not.toHaveBeenCalled();
    expect(mockedSettle).not.toHaveBeenCalled();
  });

  it("rejects events whose signature fails verification with a 400", async () => {
    mockedConstructEvent.mockImplementation(() => {
      throw new Error("Invalid signature");
    });

    const response = await POST(makeRequest("{}"));
    expect(response.status).toBe(400);
    expect(mockedSettle).not.toHaveBeenCalled();
  });

  it("settles orders for a verified checkout.session.completed event", async () => {
    mockedConstructEvent.mockReturnValue(completedEvent as never);

    const response = await POST(makeRequest(JSON.stringify(completedEvent)));
    expect(response.status).toBe(200);
    expect(mockedSettle).toHaveBeenCalledTimes(1);
    expect(mockedSettle).toHaveBeenCalledWith(completedEvent.data.object);
  });

  it("settles orders for a verified async_payment_succeeded event", async () => {
    mockedConstructEvent.mockReturnValue(asyncPaymentEvent as never);

    const response = await POST(makeRequest(JSON.stringify(asyncPaymentEvent)));
    expect(response.status).toBe(200);
    expect(mockedSettle).toHaveBeenCalledWith(asyncPaymentEvent.data.object);
  });

  it("acknowledges unrelated event types without settling", async () => {
    mockedConstructEvent.mockReturnValue({
      id: "evt_test_3",
      type: "payment_intent.created",
      data: { object: { id: "pi_test_3" } },
    } as never);

    const response = await POST(makeRequest("{}"));
    expect(response.status).toBe(200);
    expect(mockedSettle).not.toHaveBeenCalled();
  });
});
