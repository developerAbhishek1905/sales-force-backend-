-- CreateTable
CREATE TABLE "outlets" (
    "id" SERIAL NOT NULL,
    "type" TEXT NOT NULL,
    "subType" TEXT NOT NULL,
    "distributorId" INTEGER,
    "ownerName" TEXT NOT NULL,
    "shopName" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "alternateMobile" TEXT,
    "vehicleSegments" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ownerPhoto" TEXT,
    "shopPhoto" TEXT,
    "addressLine" TEXT NOT NULL,
    "countryId" INTEGER NOT NULL,
    "stateId" INTEGER NOT NULL,
    "districtId" INTEGER NOT NULL,
    "cityId" INTEGER NOT NULL,
    "pincodeId" INTEGER NOT NULL,
    "areaName" TEXT,
    "saathiStatus" TEXT NOT NULL DEFAULT 'Not Done',
    "opportunityStatus" TEXT NOT NULL DEFAULT 'COLD',
    "beat" TEXT NOT NULL,
    "gpsLocation" TEXT,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "outlets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outlet_assignees" (
    "id" SERIAL NOT NULL,
    "outletId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,

    CONSTRAINT "outlet_assignees_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "outlets_type_idx" ON "outlets"("type");

-- CreateIndex
CREATE UNIQUE INDEX "outlet_assignees_outletId_userId_key" ON "outlet_assignees"("outletId", "userId");

-- AddForeignKey
ALTER TABLE "outlets" ADD CONSTRAINT "outlets_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "distributors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlets" ADD CONSTRAINT "outlets_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlets" ADD CONSTRAINT "outlets_stateId_fkey" FOREIGN KEY ("stateId") REFERENCES "states"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlets" ADD CONSTRAINT "outlets_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlets" ADD CONSTRAINT "outlets_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlets" ADD CONSTRAINT "outlets_pincodeId_fkey" FOREIGN KEY ("pincodeId") REFERENCES "pincodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlet_assignees" ADD CONSTRAINT "outlet_assignees_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "outlets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlet_assignees" ADD CONSTRAINT "outlet_assignees_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
