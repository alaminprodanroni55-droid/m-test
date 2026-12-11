--  Admin-managed BNPL bank-card EMI issuer list shown at checkout.

ALTER TABLE "StoreSetting" ADD COLUMN "bnplEmiBanks" JSONB;
