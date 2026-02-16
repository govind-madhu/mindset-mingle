-- Custom migration to safely convert Event ID from String to Integer
-- This handles foreign key constraints properly

BEGIN;

-- Step 1: Drop foreign key constraints
ALTER TABLE "Booking" DROP CONSTRAINT IF EXISTS "Booking_eventId_fkey";
ALTER TABLE "Media" DROP CONSTRAINT IF EXISTS "Media_eventId_fkey";
ALTER TABLE "Review" DROP CONSTRAINT IF EXISTS "Review_eventId_fkey";

-- Step 2: Add temporary columns with integer type
ALTER TABLE "Event" ADD COLUMN "id_new" SERIAL;
ALTER TABLE "Booking" ADD COLUMN "eventId_new" INTEGER;
ALTER TABLE "Media" ADD COLUMN "eventId_new" INTEGER;
ALTER TABLE "Review" ADD COLUMN "eventId_new" INTEGER;

-- Step 3: Update the new columns with converted values
-- First, create a mapping of old string IDs to new integer IDs
UPDATE "Event" SET "id_new" = ROW_NUMBER() OVER (ORDER BY "createdAt");

-- Update foreign key references
UPDATE "Booking" SET "eventId_new" = e."id_new" 
FROM "Event" e 
WHERE "Booking"."eventId" = e."id";

UPDATE "Media" SET "eventId_new" = e."id_new" 
FROM "Event" e 
WHERE "Media"."eventId" = e."id";

UPDATE "Review" SET "eventId_new" = e."id_new" 
FROM "Event" e 
WHERE "Review"."eventId" = e."id";

-- Step 4: Drop old columns
ALTER TABLE "Event" DROP COLUMN "id";
ALTER TABLE "Booking" DROP COLUMN "eventId";
ALTER TABLE "Media" DROP COLUMN "eventId";
ALTER TABLE "Review" DROP COLUMN "eventId";

-- Step 5: Rename new columns to original names
ALTER TABLE "Event" RENAME COLUMN "id_new" TO "id";
ALTER TABLE "Booking" RENAME COLUMN "eventId_new" TO "eventId";
ALTER TABLE "Media" RENAME COLUMN "eventId_new" TO "eventId";
ALTER TABLE "Review" RENAME COLUMN "eventId_new" TO "eventId";

-- Step 6: Add primary key constraint back
ALTER TABLE "Event" ADD PRIMARY KEY ("id");

-- Step 7: Recreate foreign key constraints
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_eventId_fkey" 
    FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Media" ADD CONSTRAINT "Media_eventId_fkey" 
    FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Review" ADD CONSTRAINT "Review_eventId_fkey" 
    FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Step 8: Reset the sequence to continue from the highest ID
SELECT setval(pg_get_serial_sequence('"Event"', 'id'), COALESCE(MAX("id"), 1), true) FROM "Event";

COMMIT;
