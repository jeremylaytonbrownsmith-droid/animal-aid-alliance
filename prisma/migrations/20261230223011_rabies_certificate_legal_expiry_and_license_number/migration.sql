/*
  Warnings:

  - Added the required column `legalExpiresAt` to the `rabies_certificates` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "app_users" ADD COLUMN     "licenseNumber" TEXT;

-- AlterTable
-- Backfill existing (synthetic test/seed only — no real PHI per CLAUDE.md
-- hard rule) rows to issuedAt + 1 year before making the column required.
ALTER TABLE "rabies_certificates" ADD COLUMN     "legalExpiresAt" TIMESTAMP(3);
UPDATE "rabies_certificates" SET "legalExpiresAt" = "issuedAt" + INTERVAL '1 year' WHERE "legalExpiresAt" IS NULL;
ALTER TABLE "rabies_certificates" ALTER COLUMN "legalExpiresAt" SET NOT NULL;
