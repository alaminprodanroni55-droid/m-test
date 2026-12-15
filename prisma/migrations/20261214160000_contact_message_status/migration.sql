-- Read/resolve tracking for customer messages. Existing rows stay actionable
-- via the 'New' column default; the admin marks messages Read or Resolved.
ALTER TABLE "ContactMessage" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'New';

-- CreateIndex
CREATE INDEX "ContactMessage_status_date_idx" ON "ContactMessage"("status", "date" DESC);
