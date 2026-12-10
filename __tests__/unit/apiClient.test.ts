import { ApiError, apiFetch, postJson } from "@/lib/api/client";
import { CouponValidationResponseSchema, RegisterResponseSchema } from "@/lib/api/schemas";

const fetchMock = jest.fn();

beforeEach(() => {
  global.fetch = fetchMock as unknown as typeof fetch;
});

afterEach(() => {
  fetchMock.mockReset();
});

describe("apiFetch", () => {
  it("returns the schema-parsed response on success", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        valid: true,
        code: "MAISON10",
        discountType: "percentage",
        value: 10,
        discountAmount: 25,
        label: "MAISON10 (10% Off)",
      }),
    });

    const data = await postJson("/api/coupons/validate", CouponValidationResponseSchema, { code: "MAISON10", email: "a@b.com", subtotal: 250 });

    expect(data).toEqual({
      valid: true,
      code: "MAISON10",
      discountType: "percentage",
      value: 10,
      discountAmount: 25,
      label: "MAISON10 (10% Off)",
    });
    const [, init] = fetchMock.mock.calls[0];
    expect(init).toEqual({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "MAISON10", email: "a@b.com", subtotal: 250 }),
    });
  });

  it("throws ApiError with the server's message on non-2xx responses", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 409,
      json: async () => ({ error: "You are already a member of our VIP Circle." }),
    });

    await expect(
      apiFetch("/api/newsletter", RegisterResponseSchema)
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 409,
      message: "You are already a member of our VIP Circle.",
    });
  });

  it("falls back to a generic message when the error body is not an envelope", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => null,
    });

    await expect(apiFetch("/api/orders", RegisterResponseSchema)).rejects.toMatchObject({
      status: 500,
      message: "Request failed with status 500.",
    });
  });

  it("throws ApiError when a 2xx response does not match the schema", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: true, message: "Account created successfully." }),
    });

    await expect(apiFetch("/api/auth/register", RegisterResponseSchema)).rejects.toMatchObject({
      name: "ApiError",
      status: 200,
      message: "Received unexpected data from the server.",
    });
  });

  it("maps network failures to an ApiError with status 0", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await expect(apiFetch("/api/products", RegisterResponseSchema)).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
      message: "Network error. Please check your connection.",
    });
  });

  it("preserves instanceof for caught errors so callers can branch", async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400, json: async () => ({ error: "Bad" }) });

    try {
      await apiFetch("/api/orders", RegisterResponseSchema);
      throw new Error("should not reach");
    } catch (err) {
      expect(err instanceof ApiError).toBe(true);
    }
  });
});
