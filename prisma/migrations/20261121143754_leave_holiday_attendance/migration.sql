-- CreateTable
CREATE TABLE "leaves" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "fromDate" DATE NOT NULL,
    "toDate" DATE NOT NULL,
    "type" TEXT,
    "balType" TEXT,
    "reason" TEXT,
    "leaveStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "leaves_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "holidays" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "holidayDate" DATE NOT NULL,
    "branchId" INTEGER,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "holidays_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendances" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "punchinDate" DATE NOT NULL,
    "punchinTime" TEXT,
    "punchinLatitude" DOUBLE PRECISION,
    "punchinLongitude" DOUBLE PRECISION,
    "punchinAddress" TEXT,
    "punchinImage" TEXT,
    "punchinSummary" TEXT,
    "punchinFrom" TEXT,
    "punchoutDate" DATE,
    "punchoutTime" TEXT,
    "punchoutLatitude" DOUBLE PRECISION,
    "punchoutLongitude" DOUBLE PRECISION,
    "punchoutAddress" TEXT,
    "punchoutImage" TEXT,
    "punchoutSummary" TEXT,
    "beatId" INTEGER,
    "workedTime" TEXT,
    "approveRejectById" INTEGER,
    "flag" TEXT,
    "workingType" TEXT,
    "attendanceStatus" TEXT,
    "remarkStatus" TEXT,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attendances_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "attendances_userId_punchinDate_idx" ON "attendances"("userId", "punchinDate");

-- AddForeignKey
ALTER TABLE "leaves" ADD CONSTRAINT "leaves_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "holidays" ADD CONSTRAINT "holidays_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendances" ADD CONSTRAINT "attendances_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendances" ADD CONSTRAINT "attendances_approveRejectById_fkey" FOREIGN KEY ("approveRejectById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
