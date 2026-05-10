-- Add THUMBNAIL type to MediaType enum
ALTER TYPE "MediaType" ADD VALUE IF NOT EXISTS 'THUMBNAIL';

-- Optional: Update existing thumbnail images to use THUMBNAIL type
-- This identifies images stored in Media table that are also referenced as thumbnails in Experience/Event tables
-- UPDATE "Media" SET type = 'THUMBNAIL' WHERE url IN (
--   SELECT "imageUrl" FROM "Experience" WHERE "imageUrl" IS NOT NULL
--   UNION
--   SELECT "thumbnailUrl" FROM "Experience" WHERE "thumbnailUrl" IS NOT NULL
--   UNION
--   SELECT "imageUrl" FROM "Event" WHERE "imageUrl" IS NOT NULL
--   UNION
--   SELECT "thumbnailUrl" FROM "Event" WHERE "thumbnailUrl" IS NOT NULL
-- );
