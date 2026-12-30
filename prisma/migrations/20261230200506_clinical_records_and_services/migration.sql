-- CreateEnum
CREATE TYPE "ExamFinding" AS ENUM ('NORMAL', 'ABNORMAL', 'COULD_NOT_EXAM');

-- CreateEnum
CREATE TYPE "ExamDecision" AS ENUM ('APPROVED', 'DEFERRED', 'DECLINED');

-- CreateEnum
CREATE TYPE "VaccineType" AS ENUM ('RABIES', 'FVRCP', 'DAPP_DHPP', 'FELV', 'BORDETELLA', 'OTHER');

-- CreateEnum
CREATE TYPE "VaccineDoseType" AS ENUM ('INITIAL', 'BOOSTER');

-- CreateTable
CREATE TABLE "services" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_packages" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "service_packages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_package_items" (
    "id" TEXT NOT NULL,
    "packageId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,

    CONSTRAINT "service_package_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_services" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "serviceId" TEXT,
    "servicePackageId" TEXT,
    "priceCentsAtBooking" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appointment_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pre_op_exams" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "examVeterinarianId" TEXT NOT NULL,
    "examTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "weightLb" DECIMAL(6,2),
    "temperatureF" DECIMAL(4,1),
    "pulseBpm" INTEGER,
    "respiratoryRate" INTEGER,
    "tpr" "ExamFinding",
    "subjective" "ExamFinding",
    "objective" "ExamFinding",
    "mucousMembranes" TEXT,
    "capillaryRefill" TEXT,
    "hydration" TEXT,
    "bodyConditionScore" INTEGER,
    "heartLungAssessment" TEXT,
    "isPregnant" BOOLEAN NOT NULL DEFAULT false,
    "isInHeat" BOOLEAN NOT NULL DEFAULT false,
    "isLactating" BOOLEAN NOT NULL DEFAULT false,
    "isCryptorchid" BOOLEAN NOT NULL DEFAULT false,
    "abnormalitiesNotes" TEXT,
    "asaRiskClass" INTEGER,
    "extendedExamJson" JSONB,
    "highRiskWaiverRequested" BOOLEAN NOT NULL DEFAULT false,
    "decision" "ExamDecision",
    "decisionReason" TEXT,
    "veterinarianSignedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pre_op_exams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "anesthesia_records" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "prescribingVeterinarianId" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "anesthesia_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "anesthesia_drug_entries" (
    "id" TEXT NOT NULL,
    "anesthesiaRecordId" TEXT NOT NULL,
    "medicationName" TEXT NOT NULL,
    "concentration" TEXT NOT NULL,
    "prescribedDose" DECIMAL(8,3) NOT NULL,
    "calculatedDose" DECIMAL(8,3) NOT NULL,
    "calculatedVolume" DECIMAL(8,3) NOT NULL,
    "actualDose" DECIMAL(8,3),
    "actualVolume" DECIMAL(8,3),
    "route" TEXT NOT NULL,
    "administeredAt" TIMESTAMP(3),
    "administeringStaffId" TEXT,
    "verifiedByStaffId" TEXT,
    "lotNumber" TEXT,
    "notes" TEXT,

    CONSTRAINT "anesthesia_drug_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "anesthesia_monitoring_entries" (
    "id" TEXT NOT NULL,
    "anesthesiaRecordId" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "heartRate" INTEGER,
    "respiratoryRate" INTEGER,
    "spo2" INTEGER,
    "endTidalCo2" DECIMAL(5,1),
    "bloodPressure" TEXT,
    "temperatureF" DECIMAL(4,1),
    "depth" TEXT,
    "oxygenFlow" DECIMAL(5,2),
    "inhalantConcentration" DECIMAL(5,2),
    "fluids" TEXT,
    "intubatedAt" TIMESTAMP(3),
    "extubatedAt" TIMESTAMP(3),
    "complicationsNotes" TEXT,
    "interventionsNotes" TEXT,

    CONSTRAINT "anesthesia_monitoring_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "surgical_records" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "surgeonId" TEXT NOT NULL,
    "assistantId" TEXT,
    "procedure" TEXT NOT NULL,
    "surgeryStartAt" TIMESTAMP(3),
    "surgeryEndAt" TIMESTAMP(3),
    "techniqueNotes" TEXT,
    "findings" TEXT,
    "pregnancyOrCryptorchidStatus" TEXT,
    "sutureType" TEXT,
    "sutureSize" TEXT,
    "closureNotes" TEXT,
    "tattooLocation" TEXT,
    "additionalProcedures" TEXT,
    "complications" TEXT,
    "estimatedBloodLossMl" DECIMAL(6,2),
    "outcome" TEXT,
    "postOpOrders" TEXT,
    "surgeonSignedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "surgical_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vaccination_records" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "vaccineType" "VaccineType" NOT NULL,
    "product" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "lotSerial" TEXT NOT NULL,
    "expirationDate" TIMESTAMP(3) NOT NULL,
    "administrationDate" TIMESTAMP(3) NOT NULL,
    "dose" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "site" TEXT NOT NULL,
    "doseType" "VaccineDoseType" NOT NULL,
    "durationMonths" INTEGER,
    "nextDueDate" TIMESTAMP(3),
    "administeringStaffId" TEXT NOT NULL,
    "supervisingVeterinarianId" TEXT NOT NULL,
    "adverseReactionNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vaccination_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rabies_certificates" (
    "id" TEXT NOT NULL,
    "vaccinationRecordId" TEXT NOT NULL,
    "certificateNumber" TEXT NOT NULL,
    "tagNumber" TEXT,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "printedAt" TIMESTAMP(3),
    "emailedAt" TIMESTAMP(3),
    "voidedAt" TIMESTAMP(3),
    "voidedReason" TEXT,
    "replacedByCertificateId" TEXT,

    CONSTRAINT "rabies_certificates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "microchip_records" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "chipNumber" TEXT NOT NULL,
    "manufacturer" TEXT,
    "implantedAt" TIMESTAMP(3),
    "implantationSite" TEXT,
    "staffId" TEXT,
    "postImplantScanVerified" BOOLEAN NOT NULL DEFAULT false,
    "registryName" TEXT,
    "registrationStatus" TEXT,
    "registrationDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "microchip_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medications" (
    "id" TEXT NOT NULL,
    "genericName" TEXT NOT NULL,
    "brandName" TEXT,
    "drugClass" TEXT,
    "concentration" TEXT,
    "dosageForm" TEXT,
    "routes" TEXT,
    "defaultInstructions" TEXT,
    "speciesRestrictions" TEXT,
    "controlledSubstance" BOOLEAN NOT NULL DEFAULT false,
    "manufacturer" TEXT,
    "inventoryUnit" TEXT,
    "costCents" INTEGER,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "medications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prescriptions" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "medicationId" TEXT NOT NULL,
    "strength" TEXT,
    "dose" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    "quantity" TEXT NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "refills" INTEGER NOT NULL DEFAULT 0,
    "ownerInstructions" TEXT,
    "precautions" TEXT,
    "prescribingVeterinarianId" TEXT NOT NULL,
    "dispensingStaffId" TEXT,
    "dispensedAt" TIMESTAMP(3),
    "isTakeHome" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prescriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recovery_records" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "recoveryArrivalAt" TIMESTAMP(3),
    "staffId" TEXT,
    "extubatedAt" TIMESTAMP(3),
    "painScore" INTEGER,
    "incisionNotes" TEXT,
    "bleedingNotes" TEXT,
    "additionalMedicationsNotes" TEXT,
    "complicationsNotes" TEXT,
    "alertnessMobilityNotes" TEXT,
    "clearedForDischargeAt" TIMESTAMP(3),
    "clearedByStaffId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recovery_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recovery_vital_entries" (
    "id" TEXT NOT NULL,
    "recoveryRecordId" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "temperatureF" DECIMAL(4,1),
    "heartRate" INTEGER,
    "respiratoryRate" INTEGER,
    "mucousMembranes" TEXT,

    CONSTRAINT "recovery_vital_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discharge_records" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "packetUrl" TEXT,
    "acknowledgedAt" TIMESTAMP(3),
    "acknowledgedByName" TEXT,

    CONSTRAINT "discharge_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "complication_follow_ups" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "contactMethod" TEXT,
    "contactAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ownerConcerns" TEXT,
    "photoUrls" TEXT[],
    "incisionIssues" TEXT,
    "medicationReactions" TEXT,
    "complicationType" TEXT,
    "severity" TEXT,
    "veterinarianRecommendations" TEXT,
    "externalReferralNotes" TEXT,
    "treatmentCostCents" INTEGER,
    "outcome" TEXT,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "complication_follow_ups_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "service_package_items_packageId_serviceId_key" ON "service_package_items"("packageId", "serviceId");

-- CreateIndex
CREATE UNIQUE INDEX "pre_op_exams_appointmentId_key" ON "pre_op_exams"("appointmentId");

-- CreateIndex
CREATE UNIQUE INDEX "anesthesia_records_appointmentId_key" ON "anesthesia_records"("appointmentId");

-- CreateIndex
CREATE UNIQUE INDEX "surgical_records_appointmentId_key" ON "surgical_records"("appointmentId");

-- CreateIndex
CREATE UNIQUE INDEX "rabies_certificates_vaccinationRecordId_key" ON "rabies_certificates"("vaccinationRecordId");

-- CreateIndex
CREATE UNIQUE INDEX "rabies_certificates_certificateNumber_key" ON "rabies_certificates"("certificateNumber");

-- CreateIndex
CREATE UNIQUE INDEX "rabies_certificates_replacedByCertificateId_key" ON "rabies_certificates"("replacedByCertificateId");

-- CreateIndex
CREATE UNIQUE INDEX "microchip_records_appointmentId_key" ON "microchip_records"("appointmentId");

-- CreateIndex
CREATE UNIQUE INDEX "recovery_records_appointmentId_key" ON "recovery_records"("appointmentId");

-- CreateIndex
CREATE UNIQUE INDEX "discharge_records_appointmentId_key" ON "discharge_records"("appointmentId");

-- AddForeignKey
ALTER TABLE "service_package_items" ADD CONSTRAINT "service_package_items_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "service_packages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_package_items" ADD CONSTRAINT "service_package_items_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_services" ADD CONSTRAINT "appointment_services_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_services" ADD CONSTRAINT "appointment_services_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_services" ADD CONSTRAINT "appointment_services_servicePackageId_fkey" FOREIGN KEY ("servicePackageId") REFERENCES "service_packages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_op_exams" ADD CONSTRAINT "pre_op_exams_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_op_exams" ADD CONSTRAINT "pre_op_exams_examVeterinarianId_fkey" FOREIGN KEY ("examVeterinarianId") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anesthesia_records" ADD CONSTRAINT "anesthesia_records_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anesthesia_records" ADD CONSTRAINT "anesthesia_records_prescribingVeterinarianId_fkey" FOREIGN KEY ("prescribingVeterinarianId") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anesthesia_drug_entries" ADD CONSTRAINT "anesthesia_drug_entries_anesthesiaRecordId_fkey" FOREIGN KEY ("anesthesiaRecordId") REFERENCES "anesthesia_records"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anesthesia_drug_entries" ADD CONSTRAINT "anesthesia_drug_entries_administeringStaffId_fkey" FOREIGN KEY ("administeringStaffId") REFERENCES "app_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anesthesia_drug_entries" ADD CONSTRAINT "anesthesia_drug_entries_verifiedByStaffId_fkey" FOREIGN KEY ("verifiedByStaffId") REFERENCES "app_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anesthesia_monitoring_entries" ADD CONSTRAINT "anesthesia_monitoring_entries_anesthesiaRecordId_fkey" FOREIGN KEY ("anesthesiaRecordId") REFERENCES "anesthesia_records"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "surgical_records" ADD CONSTRAINT "surgical_records_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "surgical_records" ADD CONSTRAINT "surgical_records_surgeonId_fkey" FOREIGN KEY ("surgeonId") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "surgical_records" ADD CONSTRAINT "surgical_records_assistantId_fkey" FOREIGN KEY ("assistantId") REFERENCES "app_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vaccination_records" ADD CONSTRAINT "vaccination_records_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vaccination_records" ADD CONSTRAINT "vaccination_records_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vaccination_records" ADD CONSTRAINT "vaccination_records_administeringStaffId_fkey" FOREIGN KEY ("administeringStaffId") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vaccination_records" ADD CONSTRAINT "vaccination_records_supervisingVeterinarianId_fkey" FOREIGN KEY ("supervisingVeterinarianId") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rabies_certificates" ADD CONSTRAINT "rabies_certificates_vaccinationRecordId_fkey" FOREIGN KEY ("vaccinationRecordId") REFERENCES "vaccination_records"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "microchip_records" ADD CONSTRAINT "microchip_records_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "microchip_records" ADD CONSTRAINT "microchip_records_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "microchip_records" ADD CONSTRAINT "microchip_records_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "app_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_medicationId_fkey" FOREIGN KEY ("medicationId") REFERENCES "medications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_prescribingVeterinarianId_fkey" FOREIGN KEY ("prescribingVeterinarianId") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_dispensingStaffId_fkey" FOREIGN KEY ("dispensingStaffId") REFERENCES "app_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recovery_records" ADD CONSTRAINT "recovery_records_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recovery_records" ADD CONSTRAINT "recovery_records_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "app_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recovery_records" ADD CONSTRAINT "recovery_records_clearedByStaffId_fkey" FOREIGN KEY ("clearedByStaffId") REFERENCES "app_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recovery_vital_entries" ADD CONSTRAINT "recovery_vital_entries_recoveryRecordId_fkey" FOREIGN KEY ("recoveryRecordId") REFERENCES "recovery_records"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discharge_records" ADD CONSTRAINT "discharge_records_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complication_follow_ups" ADD CONSTRAINT "complication_follow_ups_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
