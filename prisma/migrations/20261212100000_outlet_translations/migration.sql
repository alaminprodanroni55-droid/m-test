-- AlterTable: adds the per-language outlet translations column (name, city,
-- address overrides) for the Flagship Outlets manager.
ALTER TABLE "StoreOutlet" ADD COLUMN "translations" JSONB;
