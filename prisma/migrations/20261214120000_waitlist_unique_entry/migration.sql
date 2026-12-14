-- Collapse duplicate waitlist registrations left by the pre-check race,
-- keeping the earliest row of each product + email + variant + size group.
DELETE FROM "Waitlist" AS a
USING "Waitlist" AS b
WHERE a."productId" = b."productId"
  AND a."email" = b."email"
  AND COALESCE(a."variant", '') = COALESCE(b."variant", '')
  AND COALESCE(a."size", '') = COALESCE(b."size", '')
  AND (a."createdAt" > b."createdAt" OR (a."createdAt" = b."createdAt" AND a."id" > b."id"));

-- Normalize NULL variant/size to empty strings so NULLs cannot bypass the
-- composite unique index (PostgreSQL treats NULLs as distinct in unique
-- constraints).
UPDATE "Waitlist" SET "variant" = '' WHERE "variant" IS NULL;
UPDATE "Waitlist" SET "size" = '' WHERE "size" IS NULL;
ALTER TABLE "Waitlist" ALTER COLUMN "variant" SET NOT NULL,
                        ALTER COLUMN "variant" SET DEFAULT '';
ALTER TABLE "Waitlist" ALTER COLUMN "size" SET NOT NULL,
                        ALTER COLUMN "size" SET DEFAULT '';

-- CreateIndex
CREATE UNIQUE INDEX "Waitlist_productId_email_variant_size_key" ON "Waitlist"("productId", "email", "variant", "size");
