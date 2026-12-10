-- database/seed.sql
--
-- ⚠️  DEMO ONLY — NEVER run against a production database.
-- Unlike scripts/seed.ts (gated by DEMO_MODE / DEMO_*_PASSWORD and refused
-- when the demo admin would collide with the real ADMIN_EMAIL), this file
-- UNCONDITIONALLY creates known-password accounts and, on conflict by email,
-- forces an existing account back to role='admin' / status='Active'. Only run
-- it on a throwaway or demo database where those accounts are meant to exist.
--
-- Demo seed data for the MAISON platform. Run on a fresh database after
-- loading database/schema.sql. All statements are idempotent (safe to
-- re-run): conflicts keep existing rows except demo account credentials,
-- which are refreshed so the accounts below always work on the demo.
--
-- Demo accounts (credentials are intentionally public and published in
-- README.md — they exist only on demo deployments):
--   Admin    : admin@maison-demo.com
--   Customer : customer@maison-demo.com
-- Passwords are stored as bcrypt hashes (bcryptjs, 10 rounds) only; the
-- plaintext values are documented in README.md, never in this file.

-- ─────────────────────────────────────────────────────────────────────
-- 1. STORE SETTINGS (single configuration row used site-wide)
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO "StoreSetting" (
  "id", "storeName", "supportEmail", "contactPhone",
  "whatsappNumber", "storeAddress", "currencySymbol",
  "newsletterCouponCode", "bankName", "bankAccName",
  "bankAccNumber", "bankRoutingSwift", "bankInstructions", "updatedAt"
) VALUES (
  'store-config-default',
  'Maison',
  'support@maison.com',
  '+1 (555) 019-0000',
  '+880 1700-000000',
  '123 Luxury Ave, Suite 100, New York, NY 10001',
  '$',
  'WELCOME10',
  'Maison Commercial Bank PLC',
  'Maison Luxury Holdings Ltd',
  'XXX-XXX-0000',
  'SWIFTXXXX (Routing: 000000000)',
  'Please initiate wire transfer to the account above and upload the deposit slip.',
  now()
)
ON CONFLICT ("id") DO UPDATE SET
  "storeName" = EXCLUDED."storeName",
  "supportEmail" = EXCLUDED."supportEmail",
  "contactPhone" = EXCLUDED."contactPhone",
  "whatsappNumber" = EXCLUDED."whatsappNumber",
  "storeAddress" = EXCLUDED."storeAddress",
  "currencySymbol" = EXCLUDED."currencySymbol",
  "newsletterCouponCode" = EXCLUDED."newsletterCouponCode",
  "updatedAt" = now();

-- ─────────────────────────────────────────────────────────────────────
-- 2. PROMOTIONAL COUPONS
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO "Coupon" ("id", "code", "discountType", "value", "minSubtotal") VALUES
  ('seed-coupon-welcome10', 'WELCOME10', 'percentage', 10, 0),
  ('seed-coupon-blackfriday20', 'BLACKFRIDAY20', 'percentage', 20, 100)
ON CONFLICT ("code") DO NOTHING;

-- ─────────────────────────────────────────────────────────────────────
-- 3. DEMO ADMIN ACCOUNT (role = admin, active)
--    ON CONFLICT by email deliberately re-promotes the row to admin so the
--    demo credentials always work; another reason to keep this file away
--    from production databases.
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO "User" (
  "id", "name", "email", "emailVerified", "passwordHash",
  "role", "balance", "status", "joinedDate", "updatedAt"
) VALUES (
  'demo-admin-0001',
  'Atelier Administrator',
  'admin@maison-demo.com',
  now(),
  '$2a$10$bWQ2JP6I5sihiYdGc2WeduU0kp5z6aK6ljpT7fSqQKyHYnkIkejpS',
  'admin',
  500.0,
  'Active',
  now() - interval '90 days',
  now() - interval '90 days'
)
ON CONFLICT ("email") DO UPDATE SET
  "passwordHash" = EXCLUDED."passwordHash",
  "role" = 'admin',
  "status" = 'Active',
  "updatedAt" = now();

-- ─────────────────────────────────────────────────────────────────────
-- 4. DEMO CUSTOMER ACCOUNT + ADDRESSES
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO "User" (
  "id", "name", "email", "emailVerified", "passwordHash",
  "role", "balance", "status", "joinedDate", "updatedAt"
) VALUES (
  'demo-customer-0001',
  'Demo Patron',
  'customer@maison-demo.com',
  now(),
  '$2a$10$Kzpge/fDzq0oSegZCSMrFOqaM84SHAfkBastZBR7jTwDRWqYAllcu',
  'user',
  150.0,
  'Active',
  now() - interval '60 days',
  now() - interval '60 days'
)
ON CONFLICT ("email") DO UPDATE SET
  "passwordHash" = EXCLUDED."passwordHash",
  "role" = 'user',
  "status" = 'Active',
  "updatedAt" = now();

INSERT INTO "Address" ("id", "type", "name", "street", "city", "postcode", "phone", "userId") VALUES
  ('demo-addr-0001', 'Shipping', 'Demo Patron', '88 Fifth Avenue, Apt 12B', 'New York', 'NY 10011', '+1 (555) 248-7710', 'demo-customer-0001'),
  ('demo-addr-0002', 'Billing',  'Demo Patron', '88 Fifth Avenue, Apt 12B', 'New York', 'NY 10011', '+1 (555) 248-7710', 'demo-customer-0001')
ON CONFLICT ("id") DO NOTHING;

-- ─────────────────────────────────────────────────────────────────────
-- 5. SAMPLE PRODUCTS (6 items across categories, real image URLs)
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO "Product" (
  "id", "sku", "image", "category", "title", "price", "oldPrice",
  "details", "variants", "attributes", "createdAt", "updatedAt"
) VALUES
  (1, 'ATR-520-EDP',
   'https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/1b16de38bfb2a09e-1790582455979.webp',
   'Atelier / Fragrance', 'Eau de Parfum — Atelier No. 5', 135, 175,
   'An intimate amber floral composition blended in small batches at our in-house atelier.',
   '[]', '{"material":"Eau de Parfum 50ml"}', now(), now()),
  (3, 'ACC-218-CBG',
   'https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/53b5ac816d761074-1790583664476.webp',
   'Accessories', 'Cashmere-Blend Gloves', 85, 110,
   'Feather-light cashmere blend with hand-finished seaming and supple kid-leather palms.',
   '[]', '{"material":"Cashmere blend"}', now(), now()),
  (5, 'ACC-016-WLB',
   'https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/a85ccb3b4533312c-1790604877642.webp',
   'Accessories', 'Woven Leather Belt', 90, 110,
   'Vegetable-tanned leather straps, hand-woven over a brushed brass buckle.',
   '[]', '{"material":"Full-grain leather"}', now(), now()),
  (7, 'JW-814-SGR',
   'https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/72b407d1e2363916-1790605880447.webp',
   'Jewelry & Watches', '18k Gold-Plated Signet Ring', 95, 120,
   'A weighty signet silhouette finished in 18k gold plating over polished brass.',
   '[]', '{"material":"18k gold-plated brass"}', now(), now()),
  (9, 'JW-712-PDE',
   'https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/55b0fb265c3e738b-1790607159716.webp',
   'Jewelry & Watches', 'Pearl Drop Earrings', 140, 180,
   'Freshwater pearls suspended from hand-burnished gold vermeil drops.',
   '[]', '{"material":"Pearl and gold vermeil"}', now(), now()),
  (12, 'LGR-409-QCC',
   'https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/b801d26176319c1a-1790607352662.webp',
   'Leather Goods', 'Quilted Crossbody Clutch', 310, 380,
   'Diamond-quilted lambskin with a hand-stitched chain strap and lacquered edges.',
   '[]', '{"material":"Quilted lambskin"}', now(), now())
ON CONFLICT ("id") DO UPDATE SET
  "sku" = EXCLUDED."sku",
  "image" = EXCLUDED."image",
  "category" = EXCLUDED."category",
  "title" = EXCLUDED."title",
  "price" = EXCLUDED."price",
  "oldPrice" = EXCLUDED."oldPrice",
  "details" = EXCLUDED."details",
  "variants" = EXCLUDED."variants",
  "attributes" = EXCLUDED."attributes",
  "updatedAt" = now();

SELECT setval(pg_get_serial_sequence('"Product"', 'id'), (SELECT MAX("id") + 1 FROM "Product"), false);

-- ─────────────────────────────────────────────────────────────────────
-- 6. DEMO ORDERS for the demo customer (visible after customer login)
--    items format matches app parsing: "Title" × N, ...
--    orderItems JSON matches the verifiedItemsList shape used by
--    lib/orderValidation.ts (id, title, color, size, quantity,
--    unitPrice, totalPrice, image); size uses the app's normalised
--    "Standard" value (see lib/orderRecords.ts).
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO "Order" (
  "id", "patronName", "email", "phone", "address", "city", "postcode",
  "status", "total", "items", "orderItems",
  "discountAmount", "shippingCost", "taxCost", "date", "createdAt", "updatedAt"
) VALUES
  (
    'demo-order-0003', 'Demo Patron', 'customer@maison-demo.com',
    '+1 (555) 248-7710', '88 Fifth Avenue, Apt 12B', 'New York', 'NY 10011',
    'Ordered', 220.0,
    '"Eau de Parfum — Atelier No. 5" (Standard) × 1, "Cashmere-Blend Gloves" (Standard) × 1',
    '[{"id":1,"title":"Eau de Parfum — Atelier No. 5","color":"Default","size":"Standard","quantity":1,"unitPrice":135,"totalPrice":135,"image":"https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/1b16de38bfb2a09e-1790582455979.webp"},{"id":3,"title":"Cashmere-Blend Gloves","color":"Default","size":"Standard","quantity":1,"unitPrice":85,"totalPrice":85,"image":"https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/53b5ac816d761074-1790583664476.webp"}]'::jsonb,
    0, 0, 0,
    now() - interval '1 day', now() - interval '1 day', now() - interval '1 day'
  ),
  (
    'demo-order-0002', 'Demo Patron', 'customer@maison-demo.com',
    '+1 (555) 248-7710', '88 Fifth Avenue, Apt 12B', 'New York', 'NY 10011',
    'Shipped', 310.0,
    '"Quilted Crossbody Clutch" (Standard) × 1',
    '[{"id":12,"title":"Quilted Crossbody Clutch","color":"Default","size":"Standard","quantity":1,"unitPrice":310,"totalPrice":310,"image":"https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/b801d26176319c1a-1790607352662.webp"}]'::jsonb,
    0, 0, 0,
    now() - interval '9 days', now() - interval '9 days', now() - interval '2 days'
  ),
  (
    'demo-order-0001', 'Demo Patron', 'customer@maison-demo.com',
    '+1 (555) 248-7710', '88 Fifth Avenue, Apt 12B', 'New York', 'NY 10011',
    'Delivered', 140.0,
    '"Pearl Drop Earrings" (Standard) × 1',
    '[{"id":9,"title":"Pearl Drop Earrings","color":"Default","size":"Standard","quantity":1,"unitPrice":140,"totalPrice":140,"image":"https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/55b0fb265c3e738b-1790607159716.webp"}]'::jsonb,
    0, 0, 0,
    now() - interval '30 days', now() - interval '30 days', now() - interval '20 days'
  )
ON CONFLICT ("id") DO NOTHING;

-- ─────────────────────────────────────────────────────────────────────────────
-- 6b. DEMO ORDER ITEMS + PAYMENTS (normalized ledger rows for demo orders)
--     Mirrors the rows written by lib/orderRecords.ts at checkout/settlement.
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO "OrderItem" (
  "id", "orderId", "productId", "title", "color", "size", "quantity",
  "unitPrice", "totalPrice", "image", "sku", "isFreeGift"
) VALUES
  ('demo-item-0003-1', 'demo-order-0003', 1, 'Eau de Parfum — Atelier No. 5', 'Default', 'Standard', 1, 135, 135,
   'https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/1b16de38bfb2a09e-1790582455979.webp', 'ATR-520-EDP', false),
  ('demo-item-0003-2', 'demo-order-0003', 3, 'Cashmere-Blend Gloves', 'Default', 'Standard', 1, 85, 85,
   'https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/53b5ac816d761074-1790583664476.webp', 'ACC-218-CBG', false),
  ('demo-item-0002-1', 'demo-order-0002', 12, 'Quilted Crossbody Clutch', 'Default', 'Standard', 1, 310, 310,
   'https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/b801d26176319c1a-1790607352662.webp', 'LGR-409-QCC', false),
  ('demo-item-0001-1', 'demo-order-0001', 9, 'Pearl Drop Earrings', 'Default', 'Standard', 1, 140, 140,
   'https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/55b0fb265c3e738b-1790607159716.webp', 'JW-712-PDE', false)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "Payment" (
  "id", "orderId", "method", "provider", "status", "amount", "currency",
  "stripeSessionId", "walletApplied", "paidAt", "createdAt", "updatedAt"
) VALUES
  ('demo-payment-0003', 'demo-order-0003', 'bKash (Manual Gateway)', 'Manual', 'Ordered', 220.0, 'usd', NULL, 0, NULL,
   now() - interval '1 day', now() - interval '1 day'),
  ('demo-payment-0002', 'demo-order-0002', 'Bank Wire', 'Manual', 'Paid', 310.0, 'usd', NULL, 0,
   now() - interval '9 days', now() - interval '9 days', now() - interval '2 days'),
  ('demo-payment-0001', 'demo-order-0001', 'Card (Stripe Checkout)', 'Stripe', 'Paid', 140.0, 'usd', 'cs_demo_session_0001', 0,
   now() - interval '30 days', now() - interval '30 days', now() - interval '20 days')
ON CONFLICT ("id") DO NOTHING;
