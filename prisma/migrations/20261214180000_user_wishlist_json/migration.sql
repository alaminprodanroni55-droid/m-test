-- Server-side wishlist sync for logged-in patrons. The lightweight product
-- snapshot (same shape as the browser-storage copy) is stored as JSON so the
-- wishlist follows the account across devices.
ALTER TABLE "User" ADD COLUMN "wishlistJson" TEXT;
