-- Only adds two empty columns: existing rows keep all their values.

-- AlterTable
ALTER TABLE "Application" ADD COLUMN "interviewNotes" TEXT,
ADD COLUMN "jobDescription" TEXT;
