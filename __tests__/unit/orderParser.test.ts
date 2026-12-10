// __tests__/unit/orderParser.test.ts
// This test file verifies the order parser utility (lib/orderParser.ts) which
// extracts structured data from plain-text order strings. Such strings typically
// come from messaging apps or manual entry and contain product details, gift
// items, payment information, and optional advance payment amounts. The parser
// is critical for the admin order creation workflow because it allows staff to
// quickly convert customer messages into structured order objects without
// manual data entry.

import { parseOrderDetails } from "@/lib/orderParser";
import type { Product } from "@/types/ecommerce";

describe("Order Parser Utility Tests", () => {
  // A minimal product catalog used to match product titles and retrieve
  // associated variant details when parsing the order string.
  const mockProducts: Product[] = [
    {
      id: 1,
      title: "Atelier Velocity Runner",
      category: "Sneakers",
      price: 120,
      rating: 5,
      reviewsCount: 10,
      image: "https://example.com/shoe.jpg",
      variants: [{ color: "Crimson Red", image: "https://example.com/shoe.jpg", price: 120 }],
    },
  ];

  test("parses structured order string with MFS payment details and advance payment", () => {
    const rawOrderString =
      "Atelier Velocity Runner (Crimson Red · 42) × 2 + [FREE GIFT: Silk Scarf × 1] [Payment: bKash | Account: 01700000000 | Sender: 01800000000 | TrxID: 9X821KLP | ProofImage: https://example.com/proof.jpg] [AdvancePaid: 50]";

    const parsed = parseOrderDetails(rawOrderString, mockProducts);

    expect(parsed.advancePaid).toBe(50);
    expect(parsed.paymentMethodName).toBe("bKash");
    expect(parsed.senderInfo).toBe("01800000000");
    expect(parsed.trxInfo).toBe("9X821KLP");
    expect(parsed.proofUrl).toBe("https://example.com/proof.jpg");

    expect(parsed.parsedList.length).toBe(2);
    expect(parsed.parsedList[0].title).toBe("Atelier Velocity Runner");
    expect(parsed.parsedList[0].quantity).toBe(2);
    expect(parsed.parsedList[0].price).toBe(120);
    expect(parsed.parsedList[1].isFreeGift).toBe(true);
  });

  // Edge case: the parser should not throw when given an empty string or an
  // invalid input. Instead, it returns a default empty list and falls back to
  // a default payment method name.
  test("handles empty or malformed strings gracefully without crashing", () => {
    const parsed = parseOrderDetails("", []);
    expect(parsed.parsedList).toEqual([]);
    expect(parsed.advancePaid).toBe(0);
    expect(parsed.paymentMethodName).toBe("Standard Checkout");
  });
});
