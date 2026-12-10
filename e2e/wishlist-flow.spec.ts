// e2e/wishlist-flow.spec.ts
// End-to-end test that validates the wishlist functionality. Ensures a user
// can add a product to the wishlist from the shop page and then view the
// saved item on the private wishlist directory page.

import { test, expect } from "@playwright/test";

test.describe("Wishlist Add and Persist User Flow", () => {
  test("User can save item to wishlist and view on private wishlist directory", async ({ page }) => {
    // Navigate to the shop collection page.
    await page.goto("/shop");
    await expect(page).toHaveURL(/\/shop/);

    // Locate the wishlist toggle button on the first product card and click it.
    const wishlistButton = page.locator('article button[aria-label="Toggle Wishlist"]').first();
    await expect(wishlistButton).toBeVisible();
    await wishlistButton.click();

    // Navigate directly to the wishlist page.
    await page.goto("/wishlist");
    await expect(page).toHaveURL(/\/wishlist/);

    // Verify that the wishlist header is visible and at least one saved item appears.
    const wishlistHeader = page.locator('text="My Saved Wishlist"').first();
    await expect(wishlistHeader).toBeVisible();

    const savedArticle = page.locator("article").first();
    await expect(savedArticle).toBeVisible();
  });
});
