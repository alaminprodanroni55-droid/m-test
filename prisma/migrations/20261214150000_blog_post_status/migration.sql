-- Editorial status for journal articles. Existing rows stay live via the
-- 'Published' column default; drafts are hidden from the public storefront.
ALTER TABLE "BlogPost" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'Published';

-- CreateIndex
CREATE INDEX "BlogPost_status_date_idx" ON "BlogPost"("status", "date" DESC);
