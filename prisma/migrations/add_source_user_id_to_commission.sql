-- Add sourceUserId column to Commission table
-- This field tracks which user (e.g., host, partner) is the source of the commission

ALTER TABLE "Commission" ADD COLUMN IF NOT EXISTS "sourceUserId" TEXT;
