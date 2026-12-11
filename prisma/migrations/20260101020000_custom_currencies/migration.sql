-- Custom currencies: buyer-defined currency codes and symbols managed from
-- the admin settings UI, extending the bundled ISO presets without code.

ALTER TABLE "StoreSetting" ADD COLUMN "customCurrencies" JSONB;
