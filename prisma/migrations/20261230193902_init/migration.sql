-- CreateEnum
CREATE TYPE "StaffRole" AS ENUM ('ADMINISTRATOR', 'CLINIC_DIRECTOR', 'VETERINARIAN', 'REGISTERED_VET_TECH', 'VET_ASSISTANT', 'SUPERVISED_STUDENT', 'CHECKIN_VOLUNTEER', 'RECOVERY_VOLUNTEER', 'DISCHARGE_VOLUNTEER', 'FINANCE_ADMINISTRATOR', 'COMMUNITY_PARTNER');

-- CreateEnum
CREATE TYPE "Species" AS ENUM ('CANINE', 'FELINE', 'OTHER');

-- CreateEnum
CREATE TYPE "ReproductiveStatus" AS ENUM ('INTACT', 'SPAYED', 'NEUTERED', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "AppointmentType" AS ENUM ('SPAY', 'NEUTER', 'VACCINE', 'MICROCHIP', 'RECHECK');

-- CreateEnum
CREATE TYPE "SurgeryCategory" AS ENUM ('CANINE_SPAY', 'CANINE_NEUTER', 'FELINE_SPAY', 'FELINE_NEUTER');

-- CreateEnum
CREATE TYPE "AppointmentStatus" AS ENUM ('SCHEDULED', 'CHECKED_IN', 'PRE_OP', 'ANESTHESIA', 'SURGERY', 'VACCINATION_MICROCHIP', 'RECOVERY', 'READY_FOR_DISCHARGE', 'DISCHARGED', 'MEDICAL_HOLD', 'CANCELLED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "ConsentFormType" AS ENUM ('OWNER_REGISTRATION', 'MEDICAL_HISTORY', 'SURGICAL_ANESTHESIA_CONSENT', 'VACCINATION_MICROCHIP_AUTHORIZATION', 'EMERGENCY_TREATMENT_AUTHORIZATION', 'FINANCIAL_AGREEMENT', 'FINANCIAL_ASSISTANCE_ELIGIBILITY', 'DISCHARGE_ACKNOWLEDGMENT');

-- CreateTable
CREATE TABLE "app_users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "StaffRole" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "app_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_locations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "zip" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "clinic_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "owners" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "street" TEXT,
    "city" TEXT,
    "state" TEXT,
    "zip" TEXT,
    "county" TEXT,
    "primaryPhone" TEXT,
    "secondaryPhone" TEXT,
    "email" TEXT,
    "preferredCommunication" TEXT,
    "emergencyContactName" TEXT,
    "emergencyContactPhone" TEXT,
    "referralSource" TEXT,
    "financialAssistanceProgram" TEXT,
    "communicationConsent" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "voidedAt" TIMESTAMP(3),
    "voidedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "owners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patients" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "species" "Species" NOT NULL,
    "primaryBreed" TEXT,
    "secondaryBreed" TEXT,
    "color" TEXT,
    "sex" TEXT,
    "reproductiveStatus" "ReproductiveStatus" NOT NULL DEFAULT 'UNKNOWN',
    "birthDateActual" TIMESTAMP(3),
    "birthDateEstimated" TIMESTAMP(3),
    "weightLb" DECIMAL(6,2),
    "weightKg" DECIMAL(6,2),
    "microchipNumber" TEXT,
    "photoUrl" TEXT,
    "ownershipStatus" TEXT,
    "medicalAlerts" TEXT,
    "allergyAlerts" TEXT,
    "behavioralAlerts" TEXT,
    "voidedAt" TIMESTAMP(3),
    "voidedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prior_record_uploads" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prior_record_uploads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments" (
    "id" TEXT NOT NULL,
    "clinicLocationId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "appointmentType" "AppointmentType" NOT NULL,
    "surgeryCategory" "SurgeryCategory",
    "scheduledDate" TIMESTAMP(3) NOT NULL,
    "weightRestrictionNotes" TEXT,
    "assignedVeterinarianId" TEXT,
    "partnerAllocationNote" TEXT,
    "status" "AppointmentStatus" NOT NULL DEFAULT 'SCHEDULED',
    "statusChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancellationReason" TEXT,
    "noShowAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consent_forms" (
    "id" TEXT NOT NULL,
    "patientId" TEXT,
    "ownerId" TEXT NOT NULL,
    "formType" "ConsentFormType" NOT NULL,
    "formVersion" TEXT NOT NULL,
    "signedAt" TIMESTAMP(3) NOT NULL,
    "signedByName" TEXT NOT NULL,
    "documentUrl" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consent_forms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT,
    "targetId" TEXT,
    "before" JSONB,
    "after" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "app_users_email_key" ON "app_users"("email");

-- AddForeignKey
ALTER TABLE "patients" ADD CONSTRAINT "patients_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "owners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prior_record_uploads" ADD CONSTRAINT "prior_record_uploads_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_clinicLocationId_fkey" FOREIGN KEY ("clinicLocationId") REFERENCES "clinic_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "owners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_assignedVeterinarianId_fkey" FOREIGN KEY ("assignedVeterinarianId") REFERENCES "app_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consent_forms" ADD CONSTRAINT "consent_forms_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consent_forms" ADD CONSTRAINT "consent_forms_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "owners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "app_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
