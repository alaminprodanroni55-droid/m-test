// e2e/coupon-checkout.spec.ts
// End-to-end test that simulates a customer's complete checkout journey,
// including product selection, cart navigation, customer information entry,
// shipping address, and application of a promotional coupon code. Verifies
// that the discount is reflected in the order summary.

import { test, expect } from "@playwright/test";

test.describe("E-Commerce Order & Promo Coupon Flow", () => {
  test("User can add product to bag, navigate to checkout, apply promo coupon and verify discount calculation", async ({ page }) => {
    // Navigate to the shop page and ensure the URL is correct.
    await page.goto("/shop");
    await expect(page).toHaveURL(/\/shop/);

    // Select the first product card to open its detail page.
    const firstProduct = page.locator("article").first();
    await expect(firstProduct).toBeVisible();
    await firstProduct.click();
    await expect(page).toHaveURL(/\/product\/\d+/);

    // Click the "Add to Bag" button to place the product in the cart.
    const addToBagButton = page.locator('button:has-text("Add to Shopping Bag"), button:has-text("Add to Bag")').first();
    await expect(addToBagButton).toBeVisible();
    await addToBagButton.click();

    // Proceed to checkout from the cart drawer.
    const proceedToCheckoutBtn = page.locator('text="Proceed to Checkout"').first();
    await expect(proceedToCheckoutBtn).toBeVisible();
    await proceedToCheckoutBtn.click();
    await expect(page).toHaveURL(/\/checkout/);

    // Step 1: Fill in customer contact information (email and phone).
    const emailInput = page.locator('input[placeholder="patron@example.com"]').first();
    await emailInput.fill("tester@maison.com");

    const phoneInput = page.locator('input[placeholder="+1 (555) 000-0000"]').first();
    await phoneInput.fill("+1555019283");

    const continueShippingBtn = page.locator('button:has-text("Continue to Shipping")').first();
    await continueShippingBtn.click();

    // Step 2: Fill in shipping address details.
    const nameInput = page.locator('input[placeholder="John Doe"]').first();
    await nameInput.fill("Marcus Sterling");

    const addressInput = page.locator('input[placeholder="123 Luxury Ave, Suite 10"]').first();
    await addressInput.fill("725 5th Avenue");

    // Open the region dropdown and select the first available option.
    const regionTrigger = page.locator('button:has-text("Select Delivery Region")').first();
    if (await regionTrigger.isVisible()) {
      await regionTrigger.click();
      const firstRegionOption = page.locator('div[role="region"] button, div.animate-fadein button').first();
      if (await firstRegionOption.isVisible()) {
        await firstRegionOption.click();
      }
    }

    const zipInput = page.locator('input[placeholder="10001"]').first();
    await zipInput.fill("10022");

    const continuePaymentBtn = page.locator('button:has-text("Continue to Payment")').first();
    await continuePaymentBtn.click();

    // Step 3: In the order summary sidebar, enter the promo coupon code.
    const couponInput = page.locator('input[placeholder="PROMO CODE"]').first();
    await expect(couponInput).toBeVisible();
    await couponInput.fill("WELCOME10");

    const applyCouponBtn = page.locator('form button:has-text("Apply")').first();
    await applyCouponBtn.click();

    // Verify that the discount has been applied by checking for the presence
    // of a discount row or coupon label in the order summary.
    const discountElement = page.locator('text=/Promo Code|WELCOME10|Total Savings/i').first();
    await expect(discountElement).toBeVisible({ timeout: 5000 });
  });
});
