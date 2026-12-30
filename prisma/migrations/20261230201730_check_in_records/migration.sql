-- CreateTable
CREATE TABLE "check_in_records" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "arrivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "staffId" TEXT NOT NULL,
    "identityVerified" BOOLEAN NOT NULL DEFAULT false,
    "consentCompleted" BOOLEAN NOT NULL DEFAULT false,
    "priorRecordReviewed" BOOLEAN NOT NULL DEFAULT false,
    "lastFoodAt" TIMESTAMP(3),
    "lastWaterAt" TIMESTAMP(3),
    "currentMedicationsNotes" TEXT,
    "measuredWeightLb" DECIMAL(6,2),
    "existingMicrochipScanned" BOOLEAN NOT NULL DEFAULT false,
    "existingMicrochipNumber" TEXT,
    "crateAssignment" TEXT,
    "belongingsNotes" TEXT,
    "paymentStatus" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "check_in_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "check_in_records_appointmentId_key" ON "check_in_records"("appointmentId");

-- AddForeignKey
ALTER TABLE "check_in_records" ADD CONSTRAINT "check_in_records_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "check_in_records" ADD CONSTRAINT "check_in_records_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
