-- AlterTable
ALTER TABLE "countries" ADD COLUMN     "createdBy" TEXT,
ALTER COLUMN "code" DROP NOT NULL,
ALTER COLUMN "phoneCode" DROP NOT NULL;
