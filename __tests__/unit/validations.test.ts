// __tests__/unit/validations.test.ts
// This test file covers the Zod validation schemas defined in lib/validations.ts.
// These schemas are used throughout the API layer to validate incoming request
// payloads, protecting the application from malformed or malicious data.
// The tests ensure that each schema correctly accepts valid data and rejects
// invalid cases, with appropriate transformations (e.g., coupon code uppercasing)
// applied where defined.

import { CouponSchema, ContactSchema, OrderSchema, StripeCheckoutSchema } from "@/lib/validations";

describe("Zod API Input Validation Schemas", () => {
  // CouponSchema is used when creating or validating discount coupons.
  // It enforces a positive value, a valid discount type, and transforms the
  // code to uppercase automatically.
  describe("CouponSchema", () => {
    test("validates correct coupon data", () => {
      const validCoupon = {
        code: "welcome10",
        discountType: "percentage",
        value: 10,
        minSubtotal: 100,
      };

      const result = CouponSchema.safeParse(validCoupon);
      expect(result.success).toBe(true);
      if (result.success) {
        // The schema uppercases the code as part of validation.
        expect(result.data.code).toBe("WELCOME10");
      }
    });

    // Discount value must be a non-negative number; negative values are rejected.
    test("fails on negative discount value", () => {
      const invalidCoupon = {
        code: "DISCOUNT",
        discountType: "percentage",
        value: -15,
        minSubtotal: 0,
      };

      const result = CouponSchema.safeParse(invalidCoupon);
      expect(result.success).toBe(false);
    });
  });

  // ContactSchema validates the contact form submissions, ensuring that
  // required fields are present and the email is properly formatted.
  describe("ContactSchema", () => {
    test("validates complete contact form data", () => {
      const validContact = {
        name: "John Doe",
        email: "patron@maison.com",
        subject: "Private Styling Inquiry",
        message: "I would like to inquire about bespoke tailoring.",
      };

      const result = ContactSchema.safeParse(validContact);
      expect(result.success).toBe(true);
    });

    // Email format is a basic requirement for any follow-up communication.
    test("fails on invalid email format", () => {
      const invalidContact = {
        name: "John Doe",
        email: "not-an-email",
        subject: "Inquiry",
        message: "Short message",
      };

      const result = ContactSchema.safeParse(invalidContact);
      expect(result.success).toBe(false);
    });
  });

  // OrderSchema validates the payload when a customer places an order.
  // It requires contact details, shipping address, total, and a line-item string.
  describe("OrderSchema", () => {
    test("validates complete order payload", () => {
      const validOrder = {
        patronName: "Marcus Vance",
        email: "marcus@maison.com",
        phone: "+1555019283",
        address: "725 5th Ave",
        city: "New York",
        postcode: "10022",
        total: 299,
        items: "Leather Backpack (Black) × 1",
      };

      const result = OrderSchema.safeParse(validOrder);
      expect(result.success).toBe(true);
    });
  });

  // StripeCheckoutSchema gates the client cart submission before the
  // server-side price recalculation; malformed quantities or emails must fail.
  describe("StripeCheckoutSchema", () => {
    test("accepts a valid cart and applies item defaults", () => {
      const result = StripeCheckoutSchema.safeParse({
        orderItems: [{ id: 1, quantity: 2, color: "Black", size: "M" }],
        email: "patron@maison.com",
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.orderItems[0].promoType).toBe("standard");
        expect(result.data.orderItems[0].isFreeGift).toBe(false);
      }
    });

    test("rejects non-positive quantities and oversized carts", () => {
      const badQuantity = StripeCheckoutSchema.safeParse({
        orderItems: [{ id: 1, quantity: 0 }],
      });
      expect(badQuantity.success).toBe(false);

      const oversized = StripeCheckoutSchema.safeParse({
        orderItems: Array.from({ length: 101 }, (_, i) => ({ id: i + 1, quantity: 1 })),
      });
      expect(oversized.success).toBe(false);
    });

    test("rejects malformed email when provided", () => {
      const result = StripeCheckoutSchema.safeParse({
        orderItems: [],
        email: "not-an-email",
      });
      expect(result.success).toBe(false);
    });
  });
});
