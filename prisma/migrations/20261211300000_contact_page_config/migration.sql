-- AlterTable: adds the admin-editable Contact page content column (Page Manager).
ALTER TABLE "StoreSetting" ADD COLUMN "contactPageConfig" JSONB;
