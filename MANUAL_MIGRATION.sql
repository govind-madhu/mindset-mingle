-- ============================================
-- Manual Database Migration Script
-- Run this in your PostgreSQL database
-- ============================================

-- Step 1: Add THUMBNAIL type to MediaType enum
-- This allows distinguishing thumbnails from gallery images
ALTER TYPE "MediaType" ADD VALUE IF NOT EXISTS 'THUMBNAIL';

-- Step 2: (Optional) Update existing thumbnail records
-- Uncomment the following if you want to retroactively mark existing thumbnails
-- This identifies images that are referenced as thumbnails in Experience/Event tables

/*
UPDATE "Media" 
SET type = 'THUMBNAIL' 
WHERE url IN (
  SELECT "imageUrl" FROM "Experience" WHERE "imageUrl" IS NOT NULL
  UNION
  SELECT "thumbnailUrl" FROM "Experience" WHERE "thumbnailUrl" IS NOT NULL
  UNION
  SELECT "imageUrl" FROM "Event" WHERE "imageUrl" IS NOT NULL
  UNION
  SELECT "thumbnailUrl" FROM "Event" WHERE "thumbnailUrl" IS NOT NULL
) AND type = 'IMAGE';
*/

-- Verify the change
SELECT enum_range(NULL::\"MediaType\");
-- Expected output: {IMAGE,VIDEO,THUMBNAIL}

-- Check existing media types distribution
SELECT type, COUNT(*) as count
FROM "Media"
GROUP BY type;

-- ============================================
-- Migration Complete!
-- ============================================
-- Next steps:
-- 1. Run: npx prisma generate
-- 2. Restart your development server
-- ============================================
