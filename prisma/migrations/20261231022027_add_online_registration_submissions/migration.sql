-- CreateEnum
CREATE TYPE "OnlineRegistrationSource" AS ENUM ('JOTFORM');

-- CreateEnum
CREATE TYPE "OnlineRegistrationStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "online_registration_submissions" (
    "id" TEXT NOT NULL,
    "source" "OnlineRegistrationSource" NOT NULL,
    "externalSubmissionId" TEXT NOT NULL,
    "externalFormId" TEXT,
    "rawPayload" JSONB NOT NULL,
    "parsedOwnerFirstName" TEXT,
    "parsedOwnerLastName" TEXT,
    "parsedEmail" TEXT,
    "parsedPhone" TEXT,
    "parsedPatientName" TEXT,
    "parsedSpecies" TEXT,
    "parsedMicrochipNumber" TEXT,
    "unmappedFieldKeys" JSONB,
    "status" "OnlineRegistrationStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "reviewedByStaffId" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "createdOwnerId" TEXT,
    "createdPatientId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "online_registration_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "online_registration_submissions_source_externalSubmissionId_key" ON "online_registration_submissions"("source", "externalSubmissionId");

-- AddForeignKey
ALTER TABLE "online_registration_submissions" ADD CONSTRAINT "online_registration_submissions_reviewedByStaffId_fkey" FOREIGN KEY ("reviewedByStaffId") REFERENCES "app_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "online_registration_submissions" ADD CONSTRAINT "online_registration_submissions_createdOwnerId_fkey" FOREIGN KEY ("createdOwnerId") REFERENCES "owners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "online_registration_submissions" ADD CONSTRAINT "online_registration_submissions_createdPatientId_fkey" FOREIGN KEY ("createdPatientId") REFERENCES "patients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
