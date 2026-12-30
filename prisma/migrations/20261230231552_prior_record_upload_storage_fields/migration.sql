/*
  Warnings:

  - You are about to drop the column `fileUrl` on the `prior_record_uploads` table. All the data in the column will be lost.
  - Added the required column `fileSizeBytes` to the `prior_record_uploads` table without a default value. This is not possible if the table is not empty.
  - Added the required column `mimeType` to the `prior_record_uploads` table without a default value. This is not possible if the table is not empty.
  - Added the required column `storageKey` to the `prior_record_uploads` table without a default value. This is not possible if the table is not empty.
  - Added the required column `uploadedByStaffId` to the `prior_record_uploads` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "prior_record_uploads" DROP COLUMN "fileUrl",
ADD COLUMN     "description" TEXT,
ADD COLUMN     "fileSizeBytes" INTEGER NOT NULL,
ADD COLUMN     "mimeType" TEXT NOT NULL,
ADD COLUMN     "storageKey" TEXT NOT NULL,
ADD COLUMN     "uploadedByStaffId" TEXT NOT NULL,
ADD COLUMN     "voidedAt" TIMESTAMP(3),
ADD COLUMN     "voidedReason" TEXT;

-- AddForeignKey
ALTER TABLE "prior_record_uploads" ADD CONSTRAINT "prior_record_uploads_uploadedByStaffId_fkey" FOREIGN KEY ("uploadedByStaffId") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
