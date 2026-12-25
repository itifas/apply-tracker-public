-- Only adds: existing rows keep all their values.

-- AlterTable
ALTER TABLE "Reminder" ADD COLUMN "completedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "StepChange" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "step" INTEGER NOT NULL,
    "fromStatus" "StepStatus" NOT NULL,
    "toStatus" "StepStatus" NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StepChange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StepChange_applicationId_idx" ON "StepChange"("applicationId");

-- AddForeignKey
ALTER TABLE "StepChange" ADD CONSTRAINT "StepChange_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;
