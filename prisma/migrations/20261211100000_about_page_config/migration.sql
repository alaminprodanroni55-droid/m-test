-- Adds the editable About page content config (hero copy, roots story,
-- hero image, and brand pillars) as a single JSON column.

ALTER TABLE "StoreSetting" ADD COLUMN "aboutPageConfig" JSONB;
