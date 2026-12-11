-- AlterTable: adds the admin-editable Privacy Policy page content column (Page Manager).
ALTER TABLE "StoreSetting" ADD COLUMN "privacyPageConfig" JSONB;
