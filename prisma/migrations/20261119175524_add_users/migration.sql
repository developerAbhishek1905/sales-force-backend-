-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "roles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "employeeCode" TEXT,
    "employeeSuperCode" TEXT,
    "designationCode" TEXT,
    "department" TEXT,
    "designation" TEXT,
    "division" TEXT,
    "zone" TEXT,
    "travelPolicy" TEXT,
    "level" TEXT,
    "joiningDate" DATE,
    "dateOfBirth" DATE,
    "confirmationDate" DATE,
    "leavingDate" DATE,
    "reportingToId" INTEGER,
    "elBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "clBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "slBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "compOffBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "baseLocation" TEXT,
    "baseLatitude" DOUBLE PRECISION,
    "baseLongitude" DOUBLE PRECISION,
    "attendanceSummaryReport" BOOLEAN NOT NULL DEFAULT false,
    "tourPlan" BOOLEAN NOT NULL DEFAULT false,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_CityToUser" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_CityToUser_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_mobile_key" ON "users"("mobile");

-- CreateIndex
CREATE UNIQUE INDEX "users_employeeCode_key" ON "users"("employeeCode");

-- CreateIndex
CREATE INDEX "_CityToUser_B_index" ON "_CityToUser"("B");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_reportingToId_fkey" FOREIGN KEY ("reportingToId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CityToUser" ADD CONSTRAINT "_CityToUser_A_fkey" FOREIGN KEY ("A") REFERENCES "cities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CityToUser" ADD CONSTRAINT "_CityToUser_B_fkey" FOREIGN KEY ("B") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
