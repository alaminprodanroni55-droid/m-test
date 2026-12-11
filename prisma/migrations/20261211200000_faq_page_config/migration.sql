-- AlterTable: adds the admin-editable FAQ page content column (Page Manager).
ALTER TABLE "StoreSetting" ADD COLUMN "faqPageConfig" JSONB;
