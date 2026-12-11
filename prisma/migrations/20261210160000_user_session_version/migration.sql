--  Incremented on every password change; JWT sessions carry the version they
--  were issued with, and a mismatch invalidates them (session revocation).

ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
