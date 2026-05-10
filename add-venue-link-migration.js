require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.NETLIFY_DATABASE_URL_UNPOOLED
    }
  }
});

async function main() {
  console.log('Adding venueLink column to Experience table...');
  
  try {
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Experience" ADD COLUMN IF NOT EXISTS "venueLink" TEXT;
    `);
    
    console.log('✓ Successfully added venueLink column!');
  } catch (error) {
    console.error('Error:', error.message);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
