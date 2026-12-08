-- CreateTable
CREATE TABLE "distributors" (
    "id" SERIAL NOT NULL,
    "legalName" TEXT NOT NULL,
    "tradeName" TEXT,
    "code" TEXT NOT NULL,
    "plant" TEXT,
    "category" TEXT,
    "businessStatus" TEXT,
    "businessStartDate" DATE,
    "shopImage" TEXT,
    "profileImage" TEXT,
    "contactPerson" TEXT,
    "contactDesignation" TEXT,
    "primaryMobile" TEXT,
    "alternateMobile" TEXT,
    "primaryEmail" TEXT,
    "secondaryEmail" TEXT,
    "addressLine1" TEXT,
    "countryId" INTEGER,
    "stateId" INTEGER,
    "districtId" INTEGER,
    "cityId" INTEGER,
    "pincodeId" INTEGER,
    "shippingAddress" TEXT,
    "branchId" INTEGER,
    "area" TEXT,
    "beat" TEXT,
    "marketClassification" TEXT,
    "competitorBrands" TEXT,
    "gstNumber" TEXT,
    "panNumber" TEXT,
    "registrationType" TEXT,
    "documents" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "mou" TEXT,
    "bankName" TEXT,
    "accountHolderName" TEXT,
    "accountNumber" TEXT,
    "ifscCode" TEXT,
    "bankBranchName" TEXT,
    "creditLimit" DOUBLE PRECISION,
    "creditDays" INTEGER,
    "avgMonthlyPurchase" DOUBLE PRECISION,
    "outstandingBalance" DOUBLE PRECISION,
    "paymentMethod" TEXT,
    "cancelledCheque" TEXT,
    "monthlySalesVolume" TEXT,
    "productCategories" TEXT,
    "secondarySalesReport" TEXT,
    "salesHistory" TEXT,
    "salesExecutiveId" INTEGER,
    "supervisorId" INTEGER,
    "customerSegment" TEXT,
    "weeklyTaiAlert" TEXT,
    "targetVsAchievement" TEXT,
    "schemesUpdates" TEXT,
    "newLaunchUpdate" TEXT,
    "paymentAlert" TEXT,
    "pendingOrderList" TEXT,
    "inventoryStatus" TEXT,
    "turnover" TEXT,
    "staffStrength" TEXT,
    "vehicleCapacity" TEXT,
    "areaCoverage" TEXT,
    "otherBrands" TEXT,
    "warehouseSize" TEXT,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "distributors_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "distributors" ADD CONSTRAINT "distributors_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "distributors" ADD CONSTRAINT "distributors_stateId_fkey" FOREIGN KEY ("stateId") REFERENCES "states"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "distributors" ADD CONSTRAINT "distributors_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "districts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "distributors" ADD CONSTRAINT "distributors_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "cities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "distributors" ADD CONSTRAINT "distributors_pincodeId_fkey" FOREIGN KEY ("pincodeId") REFERENCES "pincodes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "distributors" ADD CONSTRAINT "distributors_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "distributors" ADD CONSTRAINT "distributors_salesExecutiveId_fkey" FOREIGN KEY ("salesExecutiveId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "distributors" ADD CONSTRAINT "distributors_supervisorId_fkey" FOREIGN KEY ("supervisorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
