-- AlterTable: adds the admin-editable Terms of Service page content column (Page Manager).
ALTER TABLE "StoreSetting" ADD COLUMN "termsPageConfig" JSONB;
