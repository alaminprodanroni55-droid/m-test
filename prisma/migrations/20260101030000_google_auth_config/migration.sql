-- Google OAuth (social login) credentials managed from the admin settings UI.

ALTER TABLE "StoreSetting" ADD COLUMN "googleAuthConfig" JSONB;
