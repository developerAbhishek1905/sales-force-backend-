/*
  Warnings:

  - You are about to drop the column `code` on the `states` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "states_countryId_code_key";

-- AlterTable
ALTER TABLE "cities" ADD COLUMN     "createdBy" TEXT;

-- AlterTable
ALTER TABLE "districts" ADD COLUMN     "createdBy" TEXT;

-- AlterTable
ALTER TABLE "pincodes" ADD COLUMN     "createdBy" TEXT;

-- AlterTable
ALTER TABLE "states" DROP COLUMN "code",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "gstCode" TEXT;
