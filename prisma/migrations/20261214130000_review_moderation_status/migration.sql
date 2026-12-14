-- Moderation status for reviews. Existing rows stay published via the
-- 'Approved' column default; new public submissions are set to 'Pending' by
-- the API, and admin-created rows to 'Approved'.
ALTER TABLE "Review" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'Approved';

-- CreateIndex
CREATE INDEX "Review_productId_status_idx" ON "Review"("productId", "status");
