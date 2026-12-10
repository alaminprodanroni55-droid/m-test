// e2e/admin-login-and-product-crud.spec.ts
// End-to-end test suite for administrative authentication and product management.
// Validates that an admin can log in, navigate to the product catalog, create a new
// product via the modal form, and verify its presence in the catalog table.

import { test, expect } from "@playwright/test";

test.describe("Admin Authentication and Product Management", () => {
  test("Administrator can log in and manage catalog products", async ({ page }) => {
    // Navigate to the account page to initiate the login flow.
    await page.goto("/account");

    // Dismiss the PWA install prompt if it appeared, so it cannot overlay
    // dashboard controls later in the flow.
    await page.locator('button[aria-label="Close Install Prompt"]').click({ timeout: 2000 }).catch(() => {});

    // Fill in the administrator's email address. Scoped to <main>: the global
    // page also contains the footer newsletter input of the same type.
    const emailInput = page.locator('main input[type="email"]').first();
    await emailInput.fill("admin@maison.com");

    // Fill in the administrator's password.
    const passwordInput = page.locator('input[type="password"]').first();
    await passwordInput.fill("Admin123456!");

    // Click the login button (supports both text variants).
    const loginButton = page.locator('button:has-text("Enter Private Lounge"), button[type="submit"]').first();
    await loginButton.click();

    // The app processes the credentials signIn and hard-redirects to the admin
    // dashboard itself; navigating away earlier abandons the in-flight session
    // cookie and lands on the NextAuth sign-in page instead.
    await expect(page).toHaveURL(/\/admin/, { timeout: 20000 });

    // Directly navigate to the admin dashboard's product management tab.
    await page.goto("/admin?tab=products");
    await expect(page).toHaveURL(/\/admin\?tab=products/);

    // Ensure the product catalog header is visible after navigation.
    const catalogHeader = page.locator('text="Active Products Catalog"').first();
    await expect(catalogHeader).toBeVisible();

    // Open the modal to add a new product.
    const addProductBtn = page.locator('button:has-text("Add Product")').first();
    await expect(addProductBtn).toBeVisible();
    await addProductBtn.click();

    // Fill in the product title field.
    const titleInput = page.locator('input[placeholder*="Silk Summer Scarf"]').first();
    await titleInput.fill("E2E Test Bespoke Scarf");

    // Fill in the product price field.
    const priceInput = page.locator('input[placeholder*="150"]').first();
    await priceInput.fill("220");

    // Fill in the product category field.
    const categoryInput = page.locator('input[placeholder*="Sneakers, Acoustics"]').first();
    await categoryInput.fill("Accessories");

    // Fill in the product cover image URL.
    const coverImageInput = page.locator('input[placeholder*="https://.../main.jpg"]').first();
    await coverImageInput.fill("https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=600");

    // Fill the first variant's color, a required attribute of the variant card.
    const variantColorInput = page.locator('input[placeholder*="Carbon Black"]').first();
    await variantColorInput.fill("Ivory");

    // Submit the new product form.
    const submitBtn = page.locator('button:has-text("Publish Masterpiece to Catalog")').first();
    await submitBtn.click();

    // Search for the newly created product by its title to confirm creation.
    const searchInput = page.locator('input[placeholder*="Search by Title"]').first();
    await searchInput.fill("E2E Test Bespoke Scarf");
    await page.waitForTimeout(500);

    // Verify the product row appears in the catalog.
    const productRow = page.locator('text="E2E Test Bespoke Scarf"').first();
    await expect(productRow).toBeVisible({ timeout: 10000 });
  });
});
