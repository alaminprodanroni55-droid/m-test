// e2e/e-commerce-flow.spec.ts
// End-to-end test that validates the core customer journey: browsing the
// homepage, navigating to the shop, searching for a product, viewing its
// details, adding it to the cart, and proceeding to checkout.

import { test, expect } from "@playwright/test";

test.describe("Maison E-Commerce Complete User Flow", () => {
  test("User can browse homepage, search product, add to bag and view checkout", async ({ page }) => {
    // Navigate to the homepage and verify the page title includes "Maison".
    await page.goto("/");
    await expect(page).toHaveTitle(/Maison/i);

    // The header "Shop" control is a mega-menu toggle button, not a link:
    // it opens the categories dialog, and navigation happens through the
    // "View All Categories" link inside it.
    await page.click('button:has-text("Shop")');
    await page.click('a:has-text("View All Categories")');
    await expect(page).toHaveURL(/\/shop/);

    // If the search input is visible, enter a product query and wait briefly for debounce.
    const searchInput = page.locator('input[placeholder*="Search products"]');
    if (await searchInput.isVisible()) {
      await searchInput.fill("Headphones");
      await page.waitForTimeout(500);
    }

    // Select the first product card and click to open its detail page.
    const firstProduct = page.locator("article").first();
    await expect(firstProduct).toBeVisible();
    await firstProduct.click();

    // Confirm the product detail page has loaded by checking the URL pattern.
    await expect(page).toHaveURL(/\/product\/\d+/);

    // Click the "Add to Bag" button to add the product to the cart.
    const addToBagButton = page.locator('button:has-text("Add to Shopping Bag"), button:has-text("Add to Bag")').first();
    await expect(addToBagButton).toBeVisible();
    await addToBagButton.click();

    // Verify that the cart drawer opens by checking for the checkout button.
    const checkoutButton = page.locator('text="Proceed to Checkout"');
    await expect(checkoutButton).toBeVisible();

    // The PWA install prompt (fixed overlay, bottom-right) can sit on top of
    // the checkout button in the cart drawer; dismiss it if it appeared.
    await page.locator('button[aria-label="Close Install Prompt"]').click({ timeout: 2000 }).catch(() => {});

    // Proceed to checkout and verify the URL has changed accordingly.
    await checkoutButton.click();
    await expect(page).toHaveURL(/\/checkout/);
  });
});
