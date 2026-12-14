-- AlterTable: adds the per-language payment method translations column
-- (name + structured instructions overrides) for the Banking & MFS
-- gateway manager.
ALTER TABLE "CustomPaymentMethod" ADD COLUMN "translations" JSONB;
