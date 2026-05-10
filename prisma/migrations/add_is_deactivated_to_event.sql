-- Add isDeactivated column to Event table
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "isDeactivated" BOOLEAN NOT NULL DEFAULT false;
