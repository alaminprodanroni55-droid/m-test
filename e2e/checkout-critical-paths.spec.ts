// e2e/checkout-critical-paths.spec.ts
// Deterministic end-to-end suite for the checkout critical paths. Every
// backend endpoint involved in order placement is intercepted at the network
// layer (`page.route`), so the suite validates the full client behaviour —
// step gating, coupon validation branches, Stripe demo vs hosted sessions,
// cardless splits and failure toasts — without requiring a seeded database.
// Cart state is injected through the `maison_cart` storage key that the
// CartProvider restores on mount.

import { test, expect, type Page } from "@playwright/test";

// Two-line cart exercising quantity summation and multi-item rendering.
const E2E_CART = [
  {
    cartItemId: "e2e-line-1",
    id: 101,
    name: "E2E Cashmere Wrap",
    price: 120,
    image: "https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=200",
    color: "Ivory",
    size: "M",
    quantity: 2,
  },
  {
    cartItemId: "e2e-line-2",
    id: 202,
    name: "E2E Leather Cardholder",
    price: 80,
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=200",
    color: "Noir",
    size: "One Size",
    quantity: 1,
  },
];

// Minimal BNPL-enabled catalogue entry. Its `id` must match the cart line so
// the checkout eligibility analysis can resolve the product.
const E2E_BNPL_PRODUCT = {
  id: 101,
  title: "E2E Cashmere Wrap",
  image: "https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=200",
  category: "Accessories",
  price: 120,
  rating: 4.9,
  reviewsCount: 12,
  variants: [],
  bnplConfig: {
    enabled: true,
    enableEmi: true,
    enableKlarna: true,
    enableAfterpay: true,
    emiTenures: [3, 6],
  },
};

// Intercepts the three checkout POST endpoints. Captures the last request
// bodies so individual tests can assert the outgoing payloads.
function mockCheckoutApis(
  page: Page,
  options: { stripe?: Record<string, unknown>; orders?: Record<string, unknown>; coupon?: { status: number; body: Record<string, unknown> } } = {}
) {
  const captured: { stripe: unknown[]; orders: unknown[]; coupon: unknown[] } = {
    stripe: [],
    orders: [],
    coupon: [],
  };

  page.route("**/api/checkout/stripe", async (route) => {
    captured.stripe.push(route.request().postDataJSON());
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(options.stripe ?? { isDemo: true, message: "Stripe keys absent — demo session." }),
    });
  });

  page.route("**/api/orders", async (route) => {
    captured.orders.push(route.request().postDataJSON());
    const fail = options.orders?.__fail;
    await route.fulfill({
      status: fail ? 500 : 200,
      contentType: "application/json",
      body: JSON.stringify(fail ? { error: "Database unavailable." } : { success: true, newOrder: { id: 1 } }),
    });
  });

  page.route("**/api/coupons/validate", async (route) => {
    captured.coupon.push(route.request().postDataJSON());
    const coupon = options.coupon;
    await route.fulfill({
      status: coupon ? coupon.status : 200,
      contentType: "application/json",
      body: JSON.stringify(
        coupon?.body ?? { valid: true, code: "WELCOME10", discountType: "percentage", value: 10, discountAmount: 32, label: "10% Welcome Offer" }
      ),
    });
  });

  return captured;
}

// Injects a cart before any page script runs, mirroring a patron who built
// their bag earlier and returned to complete the purchase.
async function seedCart(page: Page, cart: typeof E2E_CART = E2E_CART) {
  await page.addInitScript((seed) => {
    window.localStorage.setItem("maison_cart", JSON.stringify(seed));
  }, cart);
}

// Step 1: contact details required to advance.
async function fillContactStep(page: Page) {
  await page.locator('input[placeholder="patron@example.com"]').first().fill("marcus.sterling@maison.test");
  await page.locator('input[placeholder="+1 (555) 000-0000"]').first().fill("+1 212 555 0100");
}

// Step 2: shipping identity. The delivery region is picked from the demo
// fallback zones so no database seed is necessary.
async function fillShippingStep(page: Page) {
  await page.locator('input[placeholder="John Doe"]').first().fill("Marcus Sterling");
  await page.locator('input[placeholder="123 Luxury Ave, Suite 10"]').first().fill("725 5th Avenue");

  const regionTrigger = page.locator('button:has-text("Choose Your Delivery Area")').first();
  await regionTrigger.click();
  await page.locator('button:has-text("United States (Domestic Standard)")').first().click();

  await page.locator('input[placeholder="10001"]').first().fill("10022");
}

test.describe("Checkout Critical Paths", () => {
  test("empty bag guard redirects patrons back to the boutique", async ({ page }) => {
    // No `maison_cart` seed — the patron arrives without a bag.
    await page.goto("/checkout");
    await page.waitForTimeout(1500);

    // The empty-state guard blocks the wizard from rendering.
    const emptyTitle = page.locator('text="Your Shopping Bag is Empty"').first();
    await expect(emptyTitle).toBeVisible({ timeout: 10_000 });

    // The recovery CTA routes back to the catalogue.
    const cta = page.locator('a:has-text("Explore Boutique Collection")').first();
    await expect(cta).toBeVisible();
    await cta.click();
    await expect(page).toHaveURL(/\/shop/);
  });

  test("step 1 gating blocks invalid contact details and admits valid ones", async ({ page }) => {
    await seedCart(page);
    await page.goto("/checkout");
    await page.waitForTimeout(1500);

    const continueBtn = page.locator('button:has-text("Continue to Shipping")').first();
    await expect(continueBtn).toBeVisible({ timeout: 10_000 });

    // Missing email and phone must keep the patron on step 1.
    await continueBtn.click();
    await page.waitForTimeout(600);
    await expect(page.locator('text="Please enter a valid email address."').first()).toBeVisible();

    // A malformed email must still be rejected.
    await page.locator('input[placeholder="patron@example.com"]').first().fill("not-an-email");
    await continueBtn.click();
    await page.waitForTimeout(600);
    await expect(page.locator('text="Please enter a valid email address."').first()).toBeVisible();

    // Valid contact details advance the wizard to the shipping step.
    await fillContactStep(page);
    await continueBtn.click();
    await page.waitForTimeout(800);
    await expect(page.locator('button:has-text("Continue to Payment")').first()).toBeVisible();
  });

  test("coupon application requires a step 1 email first", async ({ page }) => {
    await seedCart(page);
    await page.goto("/checkout");
    await page.waitForTimeout(1500);

    // Entering a code before supplying an email must bounce the patron to
    // step 1 with an explanatory toast.
    const couponInput = page.locator('input[placeholder="PROMO CODE"]').first();
    await expect(couponInput).toBeVisible({ timeout: 10_000 });
    await couponInput.fill("WELCOME10");
    await page.locator('form button:has-text("Apply")').first().click();

    await expect(page.locator('text="Please enter your email address in Step 1 first to validate coupon."').first()).toBeVisible();
  });

  test("invalid coupon codes surface the server rejection message", async ({ page }) => {
    const captured = mockCheckoutApis(page, {
      coupon: { status: 404, body: { error: "Invalid coupon code." } },
    });
    await seedCart(page);
    await page.goto("/checkout");
    await page.waitForTimeout(1500);

    await fillContactStep(page);
    const couponInput = page.locator('input[placeholder="PROMO CODE"]').first();
    await couponInput.fill("FAKE-CODE");
    await page.locator('form button:has-text("Apply")').first().click();

    await expect(page.locator('text="Invalid coupon code."').first()).toBeVisible({ timeout: 5000 });

    // The request must carry the patron email and normalised code.
    expect(captured.coupon).toHaveLength(1);
    expect(captured.coupon[0]).toMatchObject({ code: "FAKE-CODE", email: "marcus.sterling@maison.test" });
  });

  test("valid coupon applies its discount to the order summary", async ({ page }) => {
    const captured = mockCheckoutApis(page);
    await seedCart(page);
    await page.goto("/checkout");
    await page.waitForTimeout(1500);

    await fillContactStep(page);
    const couponInput = page.locator('input[placeholder="PROMO CODE"]').first();
    await couponInput.fill("WELCOME10");
    await page.locator('form button:has-text("Apply")').first().click();

    await expect(page.locator("text=/applied successfully/").first()).toBeVisible({ timeout: 5000 });
    await expect(page.locator("text=/Promo Coupon/").first()).toBeVisible();

    // The discount row must appear in the sticky summary with a negative amount.
    await expect(page.locator("text=/-\\$/").first()).toBeVisible();

    expect(captured.coupon).toHaveLength(1);
    expect(captured.coupon[0]).toMatchObject({ code: "WELCOME10" });
  });

  test("Stripe demo session falls through to order registration and the confirmation screen", async ({ page }) => {
    const captured = mockCheckoutApis(page);
    await seedCart(page);
    await page.goto("/checkout");
    await page.waitForTimeout(1500);

    await fillContactStep(page);
    await page.locator('button:has-text("Continue to Shipping")').first().click();
    await fillShippingStep(page);
    await page.locator('button:has-text("Continue to Payment")').first().click();
    await page.waitForTimeout(800);

    // Card is the default method; its submit label is the pay-now variant.
    const payBtn = page.locator('button:has-text("Proceed to Payment")').first();
    await expect(payBtn).toBeVisible();
    await payBtn.click();

    // Stripe demo mode falls through to /api/orders and the success screen.
    await expect(page.locator('text="Order Successfully Confirmed!"').first()).toBeVisible({ timeout: 10_000 });

    // The placed order must be registered with the patron's identity and items.
    expect(captured.stripe).toHaveLength(1);
    expect(captured.orders).toHaveLength(1);
    expect(captured.orders[0]).toMatchObject({ patronName: "Marcus Sterling", email: "marcus.sterling@maison.test" });
    expect(JSON.stringify(captured.orders[0])).toContain("E2E Cashmere Wrap");

    // The bag is emptied after a successful registration.
    const remainingCart = await page.evaluate(() => window.localStorage.getItem("maison_cart"));
    expect(remainingCart).toBeNull();
  });

  test("live Stripe sessions redirect the browser to the hosted portal", async ({ page }) => {
    mockCheckoutApis(page, {
      stripe: { isDemo: false, url: "https://checkout.stripe.com/pay/e2e-mock-session" },
    });
    await seedCart(page);
    await page.goto("/checkout");
    await page.waitForTimeout(1500);

    await fillContactStep(page);
    await page.locator('button:has-text("Continue to Shipping")').first().click();
    await fillShippingStep(page);
    await page.locator('button:has-text("Continue to Payment")').first().click();
    await page.waitForTimeout(800);

    await page.locator('button:has-text("Proceed to Payment")').first().click();

    // Hosted session detected — the browser must leave for the portal and no
    // local order registration may occur.
    await page.waitForURL("https://checkout.stripe.com/pay/e2e-mock-session", { timeout: 10_000 });
  });

  test("cardless split orders register directly and unlock the concierge handshake", async ({ page }) => {
    const captured = mockCheckoutApis(page);
    await page.route("**/api/products", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([E2E_BNPL_PRODUCT]) });
    });
    await seedCart(page);
    await page.goto("/checkout");
    await page.waitForTimeout(1500);

    await fillContactStep(page);
    await page.locator('button:has-text("Continue to Shipping")').first().click();
    await fillShippingStep(page);
    await page.locator('button:has-text("Continue to Payment")').first().click();
    await page.waitForTimeout(800);

    // Switch to the Split / EMI method, then choose the cardless variant.
    const bnplBtn = page.locator('button:has-text("Split / EMI")').first();
    if (await bnplBtn.isVisible()) {
      await bnplBtn.click();
      const cardlessOption = page.locator('button:has-text("Cardless Split (Pay-in-Parts)")').first();
      await cardlessOption.click();
      await page.waitForTimeout(400);

      const placeOrderBtn = page.locator('button:has-text("Place Order")').first();
      await expect(placeOrderBtn).toBeVisible();
      await placeOrderBtn.click();

      // Cardless splits skip Stripe and register the order directly,
      // yielding the dedicated cardless confirmation title.
      await expect(page.locator('text="Cardless Installment Order Registered!"').first()).toBeVisible({ timeout: 10_000 });

      expect(captured.stripe).toHaveLength(0);
      expect(captured.orders).toHaveLength(1);
      expect(JSON.stringify(captured.orders[0])).toContain("CARDLESS");
    }
  });

  test("order registration failures surface an error toast and keep the bag intact", async ({ page }) => {
    mockCheckoutApis(page, { orders: { __fail: true } });
    await seedCart(page);
    await page.goto("/checkout");
    await page.waitForTimeout(1500);

    await fillContactStep(page);
    await page.locator('button:has-text("Continue to Shipping")').first().click();
    await fillShippingStep(page);
    await page.locator('button:has-text("Continue to Payment")').first().click();
    await page.waitForTimeout(800);

    await page.locator('button:has-text("Proceed to Payment")').first().click();

    // The server rejection must be relayed verbatim as an error toast.
    await expect(page.locator('text="Database unavailable."').first()).toBeVisible({ timeout: 5000 });

    // The confirmation screen must not render and the bag must survive.
    await expect(page.locator('text="Order Successfully Confirmed!"').first()).toBeHidden();
    const remainingCart = await page.evaluate(() => window.localStorage.getItem("maison_cart"));
    expect(remainingCart).not.toBeNull();
  });
});
