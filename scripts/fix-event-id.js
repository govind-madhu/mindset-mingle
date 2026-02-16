const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixEventIdType() {
  try {
    console.log('🔧 Starting Event ID type conversion...');
    
    // Step 1: Check current Event table structure
    const events = await prisma.$queryRaw`SELECT id, title FROM "Event" LIMIT 5`;
    console.log('Current events sample:', events);
    
    // Step 2: Drop foreign key constraints
    console.log('Dropping foreign key constraints...');
    await prisma.$executeRaw`ALTER TABLE "Booking" DROP CONSTRAINT IF EXISTS "Booking_eventId_fkey"`;
    await prisma.$executeRaw`ALTER TABLE "Media" DROP CONSTRAINT IF EXISTS "Media_eventId_fkey"`;
    await prisma.$executeRaw`ALTER TABLE "Review" DROP CONSTRAINT IF EXISTS "Review_eventId_fkey"`;
    
    // Step 3: Add temporary integer columns
    console.log('Adding temporary columns...');
    await prisma.$executeRaw`ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "id_new" SERIAL`;
    await prisma.$executeRaw`ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "eventId_new" INTEGER`;
    await prisma.$executeRaw`ALTER TABLE "Media" ADD COLUMN IF NOT EXISTS "eventId_new" INTEGER`;
    await prisma.$executeRaw`ALTER TABLE "Review" ADD COLUMN IF NOT EXISTS "eventId_new" INTEGER`;
    
    // Step 4: Create mapping and update references
    console.log('Creating ID mapping...');
    
    // Get all events and create a mapping
    const allEvents = await prisma.$queryRaw`SELECT id, ROW_NUMBER() OVER (ORDER BY "createdAt") as new_id FROM "Event"`;
    
    // Update Event table with new IDs
    for (const event of allEvents) {
      await prisma.$executeRaw`UPDATE "Event" SET "id_new" = ${event.new_id} WHERE "id" = ${event.id}`;
      
      // Update foreign key references
      await prisma.$executeRaw`UPDATE "Booking" SET "eventId_new" = ${event.new_id} WHERE "eventId" = ${event.id}`;
      await prisma.$executeRaw`UPDATE "Media" SET "eventId_new" = ${event.new_id} WHERE "eventId" = ${event.id}`;
      await prisma.$executeRaw`UPDATE "Review" SET "eventId_new" = ${event.new_id} WHERE "eventId" = ${event.id}`;
    }
    
    // Step 5: Drop old columns and rename new ones
    console.log('Swapping columns...');
    await prisma.$executeRaw`ALTER TABLE "Event" DROP CONSTRAINT IF EXISTS "Event_pkey"`;
    await prisma.$executeRaw`ALTER TABLE "Event" DROP COLUMN "id"`;
    await prisma.$executeRaw`ALTER TABLE "Event" RENAME COLUMN "id_new" TO "id"`;
    await prisma.$executeRaw`ALTER TABLE "Event" ADD PRIMARY KEY ("id")`;
    
    await prisma.$executeRaw`ALTER TABLE "Booking" DROP COLUMN IF EXISTS "eventId"`;
    await prisma.$executeRaw`ALTER TABLE "Booking" RENAME COLUMN "eventId_new" TO "eventId"`;
    
    await prisma.$executeRaw`ALTER TABLE "Media" DROP COLUMN IF EXISTS "eventId"`;
    await prisma.$executeRaw`ALTER TABLE "Media" RENAME COLUMN "eventId_new" TO "eventId"`;
    
    await prisma.$executeRaw`ALTER TABLE "Review" DROP COLUMN IF EXISTS "eventId"`;
    await prisma.$executeRaw`ALTER TABLE "Review" RENAME COLUMN "eventId_new" TO "eventId"`;
    
    // Step 6: Recreate foreign key constraints
    console.log('Recreating foreign key constraints...');
    await prisma.$executeRaw`ALTER TABLE "Booking" ADD CONSTRAINT "Booking_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE`;
    await prisma.$executeRaw`ALTER TABLE "Media" ADD CONSTRAINT "Media_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE`;
    await prisma.$executeRaw`ALTER TABLE "Review" ADD CONSTRAINT "Review_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE`;
    
    // Step 7: Reset sequence
    console.log('Resetting sequence...');
    const maxId = await prisma.$queryRaw`SELECT COALESCE(MAX("id"), 0) as max_id FROM "Event"`;
    const nextId = maxId[0].max_id + 1;
    await prisma.$executeRaw`SELECT setval(pg_get_serial_sequence('"Event"', 'id'), ${nextId}, false)`;
    
    console.log('✅ Event ID conversion completed successfully!');
    
    // Verify the changes
    const updatedEvents = await prisma.$queryRaw`SELECT id, title FROM "Event" LIMIT 5`;
    console.log('Updated events sample:', updatedEvents);
    
  } catch (error) {
    console.error('❌ Error during conversion:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

fixEventIdType();
