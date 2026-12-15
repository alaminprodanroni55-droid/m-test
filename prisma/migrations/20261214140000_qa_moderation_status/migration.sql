-- Moderation status for Q&A questions and answers. Existing rows stay
-- published via the 'Approved' column default; new public submissions are set
-- to 'Pending' by the API, and admin-created rows to 'Approved'.
ALTER TABLE "Question" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'Approved';
ALTER TABLE "Answer" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'Approved';

-- CreateIndex
CREATE INDEX "Question_productId_status_idx" ON "Question"("productId", "status");
CREATE INDEX "Answer_questionId_status_idx" ON "Answer"("questionId", "status");
