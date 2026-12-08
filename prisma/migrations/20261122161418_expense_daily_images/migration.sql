-- AlterTable
ALTER TABLE "expense_types" ADD COLUMN     "isDaily" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "expenses" ADD COLUMN     "images" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "rate" DOUBLE PRECISION;
