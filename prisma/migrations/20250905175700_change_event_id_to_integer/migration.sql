-- Drop foreign key constraints first
ALTER TABLE "Booking" DROP CONSTRAINT IF EXISTS "Booking_eventId_fkey";
ALTER TABLE "Media" DROP CONSTRAINT IF EXISTS "Media_eventId_fkey";
ALTER TABLE "Review" DROP CONSTRAINT IF EXISTS "Review_eventId_fkey";

-- CreateTable
CREATE TABLE "_temp_Event" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "dateTime" TIMESTAMP(3) NOT NULL,
    "locationId" TEXT NOT NULL,
    "hostId" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "type" TEXT NOT NULL,
    "maxParticipants" INTEGER NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "agenda" TEXT[],
    "imageUrl" TEXT,

    CONSTRAINT "_temp_Event_pkey" PRIMARY KEY ("id")
);

-- Copy data from old Event table to new temp table with sequential IDs
INSERT INTO "_temp_Event" ("title", "description", "dateTime", "locationId", "hostId", "price", "type", "maxParticipants", "status", "createdAt", "updatedAt", "agenda", "imageUrl")
SELECT "title", "description", "dateTime", "locationId", "hostId", "price", "type", "maxParticipants", "status", "createdAt", "updatedAt", "agenda", "imageUrl"
FROM "Event"
ORDER BY "createdAt";

-- Update foreign key references in related tables
-- First, add temporary columns to store the new integer IDs
ALTER TABLE "Booking" ADD COLUMN "temp_eventId" INTEGER;
ALTER TABLE "Media" ADD COLUMN "temp_eventId" INTEGER;
ALTER TABLE "Review" ADD COLUMN "temp_eventId" INTEGER;

-- Update the temporary columns with the new integer IDs
UPDATE "Booking" 
SET "temp_eventId" = "_temp_Event"."id"
FROM "_temp_Event", "Event"
WHERE "Booking"."eventId" = "Event"."id" 
AND "Event"."title" = "_temp_Event"."title" 
AND "Event"."createdAt" = "_temp_Event"."createdAt";

UPDATE "Media" 
SET "temp_eventId" = "_temp_Event"."id"
FROM "_temp_Event", "Event"
WHERE "Media"."eventId" = "Event"."id" 
AND "Event"."title" = "_temp_Event"."title" 
AND "Event"."createdAt" = "_temp_Event"."createdAt";

UPDATE "Review" 
SET "temp_eventId" = "_temp_Event"."id"
FROM "_temp_Event", "Event"
WHERE "Review"."eventId" = "Event"."id" 
AND "Event"."title" = "_temp_Event"."title" 
AND "Event"."createdAt" = "_temp_Event"."createdAt";

-- Drop the old Event table
DROP TABLE "Event";

-- Rename the temp table to Event
ALTER TABLE "_temp_Event" RENAME TO "Event";

-- Drop old eventId columns and rename temp columns
ALTER TABLE "Booking" DROP COLUMN "eventId";
ALTER TABLE "Booking" RENAME COLUMN "temp_eventId" TO "eventId";

ALTER TABLE "Media" DROP COLUMN "eventId";
ALTER TABLE "Media" RENAME COLUMN "temp_eventId" TO "eventId";

ALTER TABLE "Review" DROP COLUMN "eventId";
ALTER TABLE "Review" RENAME COLUMN "temp_eventId" TO "eventId";

-- Add foreign key constraints
ALTER TABLE "Event" ADD CONSTRAINT "Event_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Event" ADD CONSTRAINT "Event_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Booking" ADD CONSTRAINT "Booking_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Media" ADD CONSTRAINT "Media_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Review" ADD CONSTRAINT "Review_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;
