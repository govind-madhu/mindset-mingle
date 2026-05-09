-- ====================================================================
-- PRODUCTION DATABASE SCHEMA FIX
-- Run this in Neon Console SQL Editor for your production database
-- ====================================================================

-- Step 1: Mark failed migration as complete
-- This unblocks future deployments
UPDATE "_prisma_migrations" 
SET finished_at = started_at + INTERVAL '1 second',
    applied_steps_count = 1
WHERE migration_name = '20250628131115_fix_country_relations'
  AND finished_at IS NULL;

-- Step 2: Add missing Payment table columns
-- These columns were added in recent migrations but never applied to production

-- Add paymentType column (for ADVANCE/FULL payment tracking)
ALTER TABLE "Payment" 
ADD COLUMN IF NOT EXISTS "paymentType" TEXT NOT NULL DEFAULT 'FULL';

-- Add remainingAmount column (for tracking balance due)
ALTER TABLE "Payment" 
ADD COLUMN IF NOT EXISTS "remainingAmount" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- Add gatewayResponse column (for storing HDFC/Razorpay response data)
ALTER TABLE "Payment" 
ADD COLUMN IF NOT EXISTS "gatewayResponse" JSONB;

-- Step 3: Add missing Booking table columns (if they don't exist)
-- These are for cancellation tracking

ALTER TABLE "Booking"
ADD COLUMN IF NOT EXISTS "cancellationRequested" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Booking"
ADD COLUMN IF NOT EXISTS "cancellationReason" TEXT;

ALTER TABLE "Booking"
ADD COLUMN IF NOT EXISTS "userCancellationReason" TEXT;

ALTER TABLE "Booking"
ADD COLUMN IF NOT EXISTS "rejectionReason" TEXT;

-- Step 4: Add PendingOrder table for temporary order data storage
-- This table stores booking data until payment is confirmed
CREATE TABLE IF NOT EXISTS "PendingOrder" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderId" TEXT NOT NULL UNIQUE,
  "bookingData" JSONB NOT NULL,
  "amount" DOUBLE PRECISION NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL
);

CREATE INDEX IF NOT EXISTS "PendingOrder_orderId_idx" ON "PendingOrder"("orderId");
CREATE INDEX IF NOT EXISTS "PendingOrder_expiresAt_idx" ON "PendingOrder"("expiresAt");

-- Step 5: Verify the changes
-- Run these queries to confirm columns exist:

SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'Payment'
  AND table_schema = 'public'
ORDER BY ordinal_position;

SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'Booking'
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- ====================================================================
-- DONE! After running this:
-- 1. Commit and push your code changes
-- 2. Redeploy on Vercel
-- 3. The app should work without schema errors
-- ====================================================================
