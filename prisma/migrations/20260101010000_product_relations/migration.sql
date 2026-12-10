-- Enforce referential integrity for rows referencing Product and align
-- product indexes with the actual substring-search query patterns.
-- Every previously soft productId reference becomes a real foreign key with
-- an explicit onDelete rule; the unused composite b-tree index is replaced
-- with trigram GIN indexes that serve case-insensitive contains() search.

-- DropIndex
DROP INDEX IF EXISTS "Product_title_sku_category_idx";

-- Substring search indexes (title, sku, category, details) matching
-- lib/searchEngine.ts query patterns (case-insensitive contains).
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS "Product_title_trgm_idx" ON "Product" USING gin ("title" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Product_sku_trgm_idx" ON "Product" USING gin ("sku" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Product_category_trgm_idx" ON "Product" USING gin ("category" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Product_details_trgm_idx" ON "Product" USING gin ("details" gin_trgm_ops);

-- ForeignKey: OrderItem.productId -> Product.id (order history is retained,
-- the reference is cleared when a product is deleted)
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ForeignKey: Review.productId -> Product.id
ALTER TABLE "Review" ADD CONSTRAINT "Review_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ForeignKey: Question.productId -> Product.id
ALTER TABLE "Question" ADD CONSTRAINT "Question_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ForeignKey: Waitlist.productId -> Product.id
ALTER TABLE "Waitlist" ADD CONSTRAINT "Waitlist_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ForeignKey: UgcPost.productId -> Product.id
ALTER TABLE "UgcPost" ADD CONSTRAINT "UgcPost_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
